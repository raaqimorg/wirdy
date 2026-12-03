import { Config, Console, Effect, Option } from 'effect';
import { readersByDayOf, readersOf, signalsOf, tapsByDayOf } from './cloudflare.ts';
import {
  alertText,
  dayText,
  detailsOf,
  dueOf,
  isSilent,
  monthLabel,
  monthText,
  nameOf,
  reportText,
  totalsOf,
  weekText,
  windowsOf,
} from './report.ts';
import type { Period, Tally, Window } from './report.ts';
import { sendMessage } from './telegram.ts';

type Settings = Effect.Success<typeof settingsFromEnv>;

const settingsFromEnv = Effect.gen(function* () {
  const analytics = {
    token: yield* Config.Redacted('CLOUDFLARE_API_TOKEN'),
    zone: yield* Config.String('CLOUDFLARE_ZONE_ID'),
  };
  const chat = {
    token: yield* Config.Redacted('TELEGRAM_BOT_TOKEN'),
    id: yield* Config.String('TELEGRAM_CHAT_ID'),
  };
  const names = yield* Config.option(Config.String('RECIPIENT_NAME'));
  const name = Option.flatMap(names, (given) => nameOf(given, Math.random()));
  return { analytics, chat, name };
});

const tapsIn = (given: Settings, window: Window) =>
  tapsByDayOf(given.analytics, window).pipe(
    Effect.map(Option.some),
    Effect.tapError((error) => Console.error(error.message)),
    Effect.orElseSucceed(() => Option.none<ReadonlyArray<Tally>>())
  );

const sendDay = (given: Settings, day: Period, forced: boolean) =>
  Effect.gen(function* () {
    const readers = yield* readersOf(given.analytics, { day: day.window, before: day.before });
    const signals = yield* signalsOf(given.analytics, day.window);
    const details = detailsOf(readers.day, signals, yield* tapsIn(given, day.window));
    const text = dayText(readers.day.length, readers.before.length, details, given.name);
    yield* sendMessage(given.chat, text, forced);
    yield* Option.match(alertText(details), {
      onNone: () => Effect.void,
      onSome: (alert) => sendMessage(given.chat, alert, true),
    });
  });

const sendWeek = (given: Settings, week: Period, forced: boolean) =>
  Effect.gen(function* () {
    const readers = yield* readersByDayOf(given.analytics, week.window);
    const before = yield* readersByDayOf(given.analytics, week.before);
    const signals = yield* signalsOf(given.analytics, week.window);
    const details = detailsOf(readers, signals, yield* tapsIn(given, week.window));
    const text = weekText(readers.length, before.length, details, given.name);
    yield* sendMessage(given.chat, text, forced);
  });

const sendMonth = (given: Settings, month: Window, forced: boolean) =>
  Effect.gen(function* () {
    const readers = yield* readersByDayOf(given.analytics, month);
    const signals = yield* signalsOf(given.analytics, month);
    const details = detailsOf(readers, signals, yield* tapsIn(given, month));
    const text = monthText(readers.length, monthLabel(month), details, given.name);
    yield* sendMessage(given.chat, text, forced);
  });

const logged = <E extends { readonly message: string }>(effect: Effect.Effect<void, E>) =>
  effect.pipe(
    Effect.tapError((error) => Console.error(error.message)),
    Effect.ignore
  );

const sendHour = (given: Settings, now: Date, forced: boolean) =>
  Effect.gen(function* () {
    const windows = windowsOf(now);
    const totals = totalsOf(yield* readersOf(given.analytics, windows));
    const taps = yield* tapsIn(given, windows.hour);
    yield* sendMessage(
      given.chat,
      reportText(totals, taps, given.name),
      isSilent(totals.hour, forced)
    );
  });

export const sendVisits = (now: Date, forced: boolean) =>
  Effect.gen(function* () {
    const due = dueOf(now);
    const given = yield* settingsFromEnv;
    if (due.hour) yield* sendHour(given, now, forced);
    yield* Option.match(due.day, {
      onNone: () => Effect.void,
      onSome: (day) => logged(sendDay(given, day, forced)),
    });
    yield* Option.match(due.week, {
      onNone: () => Effect.void,
      onSome: (week) => logged(sendWeek(given, week, forced)),
    });
    yield* Option.match(due.month, {
      onNone: () => Effect.void,
      onSome: (month) => logged(sendMonth(given, month, forced)),
    });
  });
