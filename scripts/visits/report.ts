import { Array, Option } from 'effect';
import { rememberersLabel, toArabicDigits } from '../../src/lib/arabic.ts';
import { OCCASION_IDS, sectionOf } from '../../src/lib/occasions.ts';
import { GUIDE_IDS, GUIDES } from '../../src/lib/site.ts';

export type Window = { readonly from: Date; readonly to: Date };

export type Windows = {
  readonly hour: Window;
  readonly hourBefore: Window;
};

export type Period = { readonly window: Window; readonly before: Window };

export type Due = {
  readonly hour: boolean;
  readonly day: Option.Option<Period>;
  readonly week: Option.Option<Period>;
  readonly month: Option.Option<Window>;
};

export type Client = { readonly ip: string; readonly agent: string };

export type Seen = Client & { readonly country: string };

export type Reader = Seen & { readonly source: Option.Option<string> };

export type Tagged = Client & { readonly query: string };

export type Sightings = {
  readonly seen: ReadonlyArray<Seen>;
  readonly servers: ReadonlyArray<string>;
  readonly tagged: ReadonlyArray<Tagged>;
  readonly fromQafiyah: ReadonlyArray<Client>;
  readonly traced: ReadonlyArray<Client>;
};

export type Readers<K extends string> = Readonly<Record<K, ReadonlyArray<Reader>>>;

export type Totals = {
  readonly hour: number;
  readonly hourBefore: number;
  readonly hourFromX: number;
};

export type Tally = { readonly key: string; readonly count: number };

export const SOURCE_IDS = [
  'X',
  'Instagram',
  'Snapchat',
  'TikTok',
  'Facebook',
  'Threads',
  'Google',
  'LinkedIn',
  'Telegram',
  'Pinterest',
] as const;

export type SourceId = (typeof SOURCE_IDS)[number];

export type Signals = {
  readonly pages: ReadonlyArray<Tally>;
  readonly shares: number;
  readonly posters: number;
  readonly missing: ReadonlyArray<Tally>;
  readonly failures: number;
};

export type Details = {
  readonly countries: ReadonlyArray<Tally>;
  readonly pages: ReadonlyArray<Tally>;
  readonly sources: ReadonlyArray<Tally>;
  readonly shares: number;
  readonly posters: number;
  readonly taps: Option.Option<ReadonlyArray<Tally>>;
  readonly missing: ReadonlyArray<Tally>;
  readonly failures: number;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const RIYADH = 3 * HOUR;

const spanOf = (from: number, to: number): Window => ({ from: new Date(from), to: new Date(to) });

export function windowsOf(now: Date): Windows {
  const to = Math.floor(now.getTime() / HOUR) * HOUR;
  const from = to - HOUR;
  return { hour: spanOf(from, to), hourBefore: spanOf(from - DAY, to - DAY) };
}

export const DAY_HOUR = 21;

export const WEEK_HOUR = 22;

export const WEEK_DAYS: ReadonlyArray<number> = [7, 14, 21, 28];

export const MONTH_HOUR = 23;

export const MONTH_DAY = 28;

const periodOf = (to: number, length: number): Period => ({
  window: spanOf(to - length, to),
  before: spanOf(to - 2 * length, to - length),
});

const onlyIf = <A>(due: boolean, value: () => A): Option.Option<A> =>
  due ? Option.some(value()) : Option.none();

export const SUMMARY_MINUTE = 30;

export function dueOf(now: Date): Due {
  const to = Math.floor(now.getTime() / HOUR) * HOUR;
  const riyadh = new Date(to + RIYADH);
  const hour = riyadh.getUTCHours();
  const date = riyadh.getUTCDate();
  const summary = now.getUTCMinutes() >= SUMMARY_MINUTE;
  return {
    hour: !summary,
    day: onlyIf(summary && hour === DAY_HOUR, () => periodOf(to, DAY)),
    week: onlyIf(summary && hour === WEEK_HOUR && WEEK_DAYS.includes(date), () =>
      periodOf(to, WEEK)
    ),
    month: onlyIf(summary && hour === MONTH_HOUR && date === MONTH_DAY, () =>
      spanOf(to - MONTH_DAY * DAY, to)
    ),
  };
}

const MONTHS = new Intl.DateTimeFormat('ar', { month: 'long', timeZone: 'UTC' });

export function monthLabel(month: Window): string {
  return MONTHS.format(new Date(month.to.getTime() + RIYADH));
}

export function nameOf(names: string, random: number): Option.Option<string> {
  const given = names
    .split('_')
    .map((name) => name.trim())
    .filter((name) => name !== '');
  return Array.get(given, Math.min(Math.floor(random * given.length), given.length - 1));
}

export function toCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
}

const escaped = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const bold = (text: string) => `<b>${text}</b>`;

const isFew = (n: number) => n % 100 >= 3 && n % 100 <= 10;

export function timesAccusativeLabel(n: number): string {
  if (n === 1) return 'مرة واحدة';
  if (n === 2) return 'مرتين';
  return `${toArabicDigits(n)} ${isFew(n) ? 'مرات' : 'مرة'}`;
}

const COUNTRY_NAMES: Readonly<Record<string, string>> = {
  SA: 'السعودية',
  AE: 'الإمارات',
  US: 'أمريكا',
  GB: 'بريطانيا',
  CN: 'الصين',
  HK: 'هونغ كونغ',
  MO: 'ماكاو',
  PS: 'فلسطين',
  MM: 'ميانمار',
  CD: 'الكونغو الديمقراطية',
  CG: 'الكونغو',
  CF: 'أفريقيا الوسطى',
  DO: 'الدومينيكان',
};

const REGIONS = new Intl.DisplayNames(['ar'], { type: 'region', fallback: 'none' });

const isCountryCode = (code: string) =>
  /^[A-Z]{2}$/u.test(code) && !/^(?:AA|Q[M-Z]|X[A-Z]|ZZ)$/u.test(code);

const withoutDiacritics = (text: string) => text.replaceAll(/[\u064B-\u065F\u0670]/gu, '');

export function countryLabel(code: string): Option.Option<string> {
  const known = Option.fromUndefinedOr(COUNTRY_NAMES[code]);
  return isCountryCode(code)
    ? Option.orElse(known, () =>
        Option.map(Option.fromUndefinedOr(REGIONS.of(code)), withoutDiacritics)
      )
    : known;
}

const SOURCE_NAMES: Readonly<Record<SourceId, string>> = {
  X: 'إكس',
  Instagram: 'إنستغرام',
  Snapchat: 'سناب شات',
  TikTok: 'تيك توك',
  Facebook: 'فيسبوك',
  Threads: 'ثريدز',
  Google: 'تطبيق جوجل',
  LinkedIn: 'لينكد إن',
  Telegram: 'تيليجرام',
  Pinterest: 'بنترست',
};

const SOURCE_AGENTS: Readonly<Record<SourceId, ReadonlyArray<string>>> = {
  X: ['Twitter'],
  Instagram: ['Instagram'],
  Snapchat: ['Snapchat'],
  TikTok: ['musical_ly', 'BytedanceWebview', 'TikTok'],
  Facebook: ['FBAN/', 'FBAV/', 'FB_IAB/'],
  Threads: ['Barcelona'],
  Google: ['GSA/'],
  LinkedIn: ['LinkedInApp'],
  Telegram: ['Telegram'],
  Pinterest: ['Pinterest'],
};

export function appOf(agent: string): Option.Option<SourceId> {
  return Array.findFirst(SOURCE_IDS, (id) =>
    SOURCE_AGENTS[id].some((part) => agent.includes(part))
  );
}

const UTM_SOURCES: ReadonlyMap<string, SourceId> = new Map([
  ['x', 'X'],
  ['twitter', 'X'],
  ['instagram', 'Instagram'],
  ['ig', 'Instagram'],
  ['snapchat', 'Snapchat'],
  ['tiktok', 'TikTok'],
  ['facebook', 'Facebook'],
  ['fb', 'Facebook'],
  ['threads', 'Threads'],
  ['linkedin', 'LinkedIn'],
  ['telegram', 'Telegram'],
  ['pinterest', 'Pinterest'],
]);

export const TAG = 'ref';

const TAG_LENGTH = 30;

const META_NAME = 'فيسبوك أو إنستغرام';

export const QAFIYAH_NAME = 'قافية';

const paramOf = (query: string, name: string) =>
  Option.map(
    Option.filter(
      Option.fromNullOr(new URLSearchParams(query).get(name)),
      (value) => value.trim() !== ''
    ),
    (value) => value.trim()
  );

export function tagOf(query: string): Option.Option<string> {
  return Option.map(paramOf(query, TAG), (tag) =>
    Array.fromIterable(new Intl.Segmenter('ar').segment(tag))
      .slice(0, TAG_LENGTH)
      .map((part) => part.segment)
      .join('')
  );
}

export function platformOf(query: string): Option.Option<string> {
  const known = Option.flatMap(paramOf(query, 'utm_source'), (source) =>
    Option.fromUndefinedOr(UTM_SOURCES.get(source.toLowerCase()))
  );
  return Option.orElse(
    Option.map(known, (id) => SOURCE_NAMES[id]),
    () => Option.as(paramOf(query, 'fbclid'), META_NAME)
  );
}

const clientKey = (client: Client) => `${client.ip} ${client.agent}`;

const firstOf = (queries: ReadonlyArray<string>, read: (query: string) => Option.Option<string>) =>
  Array.head(Array.getSomes(queries.map((query) => read(query))));

export function sourceOf(
  agent: string,
  queries: ReadonlyArray<string>,
  fromQafiyah: boolean
): Option.Option<string> {
  return Option.orElse(firstOf(queries, tagOf), () =>
    Option.orElse(fromQafiyah ? Option.some(QAFIYAH_NAME) : Option.none(), () =>
      Option.orElse(
        Option.map(appOf(agent), (id) => SOURCE_NAMES[id]),
        () => firstOf(queries, platformOf)
      )
    )
  );
}

export function uniqueReadersOf(readers: ReadonlyArray<Reader>): ReadonlyArray<Reader> {
  const unique = new Map<string, Reader>();
  for (const reader of readers) {
    const key = clientKey(reader);
    const known = unique.get(key);
    if (known === undefined) unique.set(key, reader);
    else if (Option.isNone(known.source)) unique.set(key, { ...known, source: reader.source });
  }
  return [...unique.values()];
}

const isComputer = (agent: string) => !/iPhone|iPad|Android/u.test(agent);

export function windowReadersOf(sightings: Sightings): ReadonlyArray<Reader> {
  const servers = new Set(sightings.servers);
  const traced = new Set(sightings.traced.map((client) => clientKey(client)));
  const queries = new Map<string, ReadonlyArray<string>>();
  for (const tagged of sightings.tagged) {
    const key = clientKey(tagged);
    queries.set(key, [...(queries.get(key) ?? []), tagged.query]);
  }
  const fromQafiyah = new Set(sightings.fromQafiyah.map((client) => clientKey(client)));
  return uniqueReadersOf(
    sightings.seen
      .filter((seen) => !servers.has(seen.ip))
      .filter((seen) => !isComputer(seen.agent) || traced.has(clientKey(seen)))
      .map((seen): Reader => {
        const key = clientKey(seen);
        return {
          ip: seen.ip,
          agent: seen.agent,
          country: seen.country,
          source: sourceOf(seen.agent, queries.get(key) ?? [], fromQafiyah.has(key)),
        };
      })
  );
}

export function daysOf(window: Window): ReadonlyArray<Window> {
  const from = window.from.getTime();
  const count = Math.ceil((window.to.getTime() - from) / DAY);
  return Array.makeBy(count, (index) =>
    spanOf(from + index * DAY, Math.min(from + (index + 1) * DAY, window.to.getTime()))
  );
}

const isFromX = (reader: Reader) => Option.exists(appOf(reader.agent), (id) => id === 'X');

export function totalsOf(readers: Readers<keyof Windows>): Totals {
  return {
    hour: readers.hour.length,
    hourBefore: readers.hourBefore.length,
    hourFromX: readers.hour.filter((reader) => isFromX(reader)).length,
  };
}

const tallyOf = (keys: ReadonlyArray<string>): ReadonlyArray<Tally> => {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts]
    .map(([key, count]): Tally => ({ key, count }))
    .toSorted((one, other) => other.count - one.count);
};

export function sumsOf(tallies: ReadonlyArray<Tally>): ReadonlyArray<Tally> {
  const sums = new Map<string, number>();
  for (const tally of tallies) sums.set(tally.key, (sums.get(tally.key) ?? 0) + tally.count);
  return [...sums]
    .map(([key, count]): Tally => ({ key, count: toCount(count) }))
    .filter((tally) => tally.count > 0)
    .toSorted((one, other) => other.count - one.count);
}

export function detailsOf(
  readers: ReadonlyArray<Reader>,
  signals: Signals,
  taps: Option.Option<ReadonlyArray<Tally>>
): Details {
  return {
    countries: tallyOf(readers.map((reader) => reader.country)),
    pages: signals.pages,
    sources: tallyOf(Array.getSomes(readers.map((reader) => reader.source))),
    shares: signals.shares,
    posters: signals.posters,
    taps,
    missing: signals.missing,
    failures: signals.failures,
  };
}

const PAGE_NAMES: ReadonlyMap<string, string> = new Map([
  ...OCCASION_IDS.map((id): [string, string] => [id, sectionOf(id).heading]),
  ...GUIDE_IDS.map((id): [string, string] => [id, GUIDES[id].heading]),
]);

export function pageLabel(path: string): Option.Option<string> {
  if (!path.startsWith('/')) return Option.none();
  const parts = path.split('/').filter((part) => part !== '');
  if (parts.length === 0) return Option.some('الرئيسية');
  if (parts.length > 2) return Option.none();
  return Option.flatMap(Array.head(parts), (part) => Option.fromUndefinedOr(PAGE_NAMES.get(part)));
}

const topOf = (
  tallies: ReadonlyArray<Tally>,
  label: (key: string) => Option.Option<string>,
  limit: number
): ReadonlyArray<Tally> => {
  const named = Array.getSomes(
    tallies.map((tally) =>
      Option.map(
        Option.filter(label(tally.key), () => tally.count > 0),
        (name): Tally => ({ key: name, count: tally.count })
      )
    )
  );
  const sums = new Map<string, number>();
  for (const tally of named) sums.set(tally.key, (sums.get(tally.key) ?? 0) + tally.count);
  return [...sums]
    .map(([key, count]): Tally => ({ key, count }))
    .toSorted((one, other) => other.count - one.count)
    .slice(0, limit);
};

const withRest = (shown: ReadonlyArray<Tally>, total: number, rest: string) => {
  const left = total - shown.reduce((sum, tally) => sum + tally.count, 0);
  return shown.length > 0 && left > 0 ? [...shown, { key: rest, count: left }] : shown;
};

const listLine = (mark: string, shown: ReadonlyArray<Tally>) =>
  shown.length === 0
    ? Option.none()
    : Option.some(
        `${mark} ${shown
          .map((tally) => `${escaped(tally.key)} ${toArabicDigits(tally.count)}`)
          .join('، ')}`
      );

const arrowOf = (now: number, before: number) => {
  if (now > before) return '↑ ';
  if (now < before) return '↓ ';
  return '';
};

const comparisonLine = (now: number, before: number, when: string) =>
  now === 0 && before === 0
    ? Option.none()
    : Option.some(`${arrowOf(now, before)}${when}: ${rememberersLabel(before)}`);

export function sourceLine(visits: number, fromX: number): Option.Option<string> {
  if (visits === 0 || fromX * 2 <= visits) return Option.none();
  if (fromX < visits) return Option.some('أغلبهم من إكس');
  if (visits === 1) return Option.some('جاء من إكس');
  if (visits === 2) return Option.some('كلاهما من إكس');
  return Option.some('كلهم من إكس');
}

export const COUNTRY_LIMIT = 100;

export const QAFIYAH_PATH = '/qafiyah';

const COUNTED = new Set<string>(OCCASION_IDS);

const onlyOf = (params: URLSearchParams, name: string) => {
  const all = params.getAll(name);
  return all.length === 1 ? Option.fromUndefinedOr(all[0]) : Option.none();
};

export function tapsOf(query: string): Option.Option<Tally> {
  const params = new URLSearchParams(query);
  const taps = Option.filter(onlyOf(params, 'n'), (n) => /^[1-9]\d{0,3}$/u.test(n));
  const page = Option.flatMap(onlyOf(params, 'p'), (path) => {
    const match = /^\/([a-z-]+)\/(?:[a-z0-9-]+\/)?$/u.exec(path);
    const occasion = match?.[1];
    return occasion !== undefined && COUNTED.has(occasion)
      ? Option.some(`/${occasion}/`)
      : Option.none();
  });
  return Option.flatMap(taps, (n) => Option.map(page, (key): Tally => ({ key, count: Number(n) })));
}

const BROWSER_NAME = 'متصفح';

export function tapsLine(taps: Option.Option<ReadonlyArray<Tally>>): Option.Option<string> {
  return Option.match(taps, {
    onNone: () => Option.some('📿 تعذّر عدّ ضغطات زر العدّ'),
    onSome: (tallies) => {
      const pages = topOf(tallies, pageLabel, PAGE_NAMES.size);
      const total = pages.reduce((sum, tally) => sum + tally.count, 0);
      return total === 0
        ? Option.none()
        : Option.some(
            `📿 ضغطوا زر العدّ ${timesAccusativeLabel(total)}: ${pages
              .map((tally) => `${escaped(tally.key)} ${toArabicDigits(tally.count)}`)
              .join('، ')}`
          );
    },
  });
}

const summaryLines = (details: Details, total: number) =>
  Array.getSomes([
    listLine('🌍', topOf(details.countries, countryLabel, COUNTRY_LIMIT)),
    listLine('🚪', topOf(details.pages, pageLabel, PAGE_NAMES.size + 1)),
    listLine(
      '🔗',
      withRest(topOf(details.sources, Option.some, details.sources.length), total, BROWSER_NAME)
    ),
    details.shares > 0
      ? Option.some(`📨 شاركوه ${timesAccusativeLabel(details.shares)}`)
      : Option.none(),
    details.posters > 0
      ? Option.some(`🖼 فتح الملصق ${timesAccusativeLabel(details.posters)}`)
      : Option.none(),
    tapsLine(details.taps),
  ]);

const BLESSING = 'كتب الله أجرك\n\nهنيئا لك هذا الأجر';

const titleOf = (name: Option.Option<string>) =>
  Option.match(name, { onNone: () => 'وردي', onSome: escaped });

const messageOf = (blocks: ReadonlyArray<string>, summary: ReadonlyArray<string>) =>
  `${[...blocks, ...(summary.length === 0 ? [] : [summary.join('\n')])].join('\n\n')}\n${BLESSING}`;

const periodText = (
  mark: string,
  counts: ReadonlyArray<string>,
  details: Details,
  total: number,
  name: Option.Option<string>
) => messageOf([`${bold(titleOf(name))} ${mark}`, counts.join('\n')], summaryLines(details, total));

export function dayText(
  day: number,
  dayBefore: number,
  details: Details,
  name: Option.Option<string>
): string {
  const counts = [
    `${bold(rememberersLabel(day))} في آخر ٢٤ ساعة`,
    ...Array.getSomes([comparisonLine(day, dayBefore, 'الـ٢٤ ساعة التي قبلها')]),
  ];
  return periodText('🌙', counts, details, day, name);
}

export function weekText(
  week: number,
  weekBefore: number,
  details: Details,
  name: Option.Option<string>
): string {
  const counts = [
    `${bold(rememberersLabel(week))} هذا الأسبوع`,
    ...Array.getSomes([comparisonLine(week, weekBefore, 'الأسبوع الذي قبله')]),
  ];
  return periodText('📅', counts, details, week, name);
}

export function monthText(
  month: number,
  label: string,
  details: Details,
  name: Option.Option<string>
): string {
  return periodText(
    '🗓',
    [`${bold(rememberersLabel(month))} في شهر ${label}`],
    details,
    month,
    name
  );
}

export function reportText(
  totals: Totals,
  taps: Option.Option<ReadonlyArray<Tally>>,
  name: Option.Option<string>
): string {
  const counts = `${bold(rememberersLabel(totals.hour))} في آخر ساعة`;
  const notes = Array.getSomes([
    comparisonLine(totals.hour, totals.hourBefore, 'أمس في مثل هذه الساعة'),
    sourceLine(totals.hour, totals.hourFromX),
    tapsLine(taps),
  ]);
  return messageOf([`${bold(titleOf(name))} 🌻`, [counts, ...notes].join('\n')], []);
}

const MISSING_LIMIT = 3;
const PATH_LENGTH = 60;

const shortPath = (path: string) =>
  path.length > PATH_LENGTH ? `${path.slice(0, PATH_LENGTH)}…` : path;

const missingHeading = (n: number) => {
  if (n === 1) return 'لم يجد الزوار اليوم هذا الرابط:';
  if (n === 2) return 'لم يجد الزوار اليوم هذين الرابطين:';
  return 'لم يجد الزوار اليوم هذه الروابط:';
};

export function alertText(details: Details): Option.Option<string> {
  const missing = details.missing.filter((tally) => tally.count >= MISSING_LIMIT);
  const lines = [
    ...(missing.length === 0
      ? []
      : [
          missingHeading(missing.length),
          ...missing.map(
            (tally) =>
              `• ${timesAccusativeLabel(tally.count)}: <code>${escaped(shortPath(tally.key))}</code>`
          ),
        ]),
    ...(details.failures === 0
      ? []
      : [
          `${missing.length === 0 ? 'أجاب الموقع اليوم' : 'وأجاب الموقع'} بخطأ ${timesAccusativeLabel(details.failures)}`,
        ]),
  ];
  return lines.length === 0
    ? Option.none()
    : Option.some(`${bold('وردي')} 🔧\n\n${lines.join('\n')}`);
}

export function isSilent(hourVisits: number, forced: boolean): boolean {
  return forced || hourVisits === 0;
}
