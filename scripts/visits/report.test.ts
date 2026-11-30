import { describe, expect, test } from 'bun:test';
import { Option } from 'effect';
import {
  COUNTRY_LIMIT,
  DAY_HOUR,
  MONTH_DAY,
  MONTH_HOUR,
  QAFIYAH_NAME,
  SUMMARY_MINUTE,
  WEEK_DAYS,
  WEEK_HOUR,
  alertText,
  appOf,
  countryLabel,
  dayText,
  daysOf,
  detailsOf,
  dueOf,
  isFinished,
  isSilent,
  monthLabel,
  monthText,
  nameOf,
  pageLabel,
  platformOf,
  reportText,
  sourceLine,
  tagOf,
  timesAccusativeLabel,
  toCount,
  totalsOf,
  uniqueReadersOf,
  weekText,
  windowReadersOf,
  windowsOf,
} from './report.ts';
import type { Details, Reader, Signals, Sightings, SourceId, Totals } from './report.ts';

const at = (iso: string) => new Date(iso);
const span = (from: string, to: string) => ({ from: at(from), to: at(to) });
const first = Option.some('الأولى');

const noon = windowsOf(at('2026-11-26T11:00:00Z'));
const midnight = windowsOf(at('2026-11-26T21:00:00Z'));

const totalsWith = (given: Partial<Totals>): Totals => ({
  hour: 0,
  day: 0,
  hourBefore: 0,
  dayBefore: 0,
  hourFromX: 0,
  ...given,
});

const summaryWith = (given: Partial<Details>): Details => ({
  countries: [],
  pages: [],
  sources: [],
  shares: 0,
  posters: 0,
  missing: [],
  failures: 0,
  ...given,
});

const signalsWith = (given: Partial<Signals>): Signals => ({
  pages: [],
  shares: 0,
  posters: 0,
  missing: [],
  failures: 0,
  ...given,
});

const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const X_APP =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/11.20';

const readerAt = (
  ip: string,
  agent = SAFARI,
  country = 'SA',
  source: Option.Option<string> = Option.none()
): Reader => ({ ip, agent, country, source });

const seenAt = (ip: string, agent = SAFARI) => ({ ip, agent, country: 'SA' });

const sightingsWith = (given: Partial<Sightings>): Sightings => ({
  seen: [],
  servers: [],
  tagged: [],
  fromQafiyah: [],
  ...given,
});

describe('windowsOf', () => {
  test('reports the hour up to the run and the Riyadh day up to it', () => {
    expect(noon.hour).toEqual(span('2026-11-26T10:00:00Z', '2026-11-26T11:00:00Z'));
    expect(noon.day).toEqual(span('2026-11-25T21:00:00Z', '2026-11-26T11:00:00Z'));
  });

  test('compares with the same hour a day before, and the whole Riyadh day before', () => {
    expect(noon.hourBefore).toEqual(span('2026-11-25T10:00:00Z', '2026-11-25T11:00:00Z'));
    expect(noon.dayBefore).toEqual(span('2026-11-24T21:00:00Z', '2026-11-25T21:00:00Z'));
  });

  test('reports the same hour from a late run', () => {
    expect(windowsOf(at('2026-11-26T11:59:00Z'))).toEqual(noon);
  });

  test('reports the whole day before from the run at Riyadh midnight', () => {
    expect(midnight.hour).toEqual(span('2026-11-26T20:00:00Z', '2026-11-26T21:00:00Z'));
    expect(midnight.day).toEqual(span('2026-11-25T21:00:00Z', '2026-11-26T21:00:00Z'));
    expect(midnight.dayBefore).toEqual(span('2026-11-24T21:00:00Z', '2026-11-25T21:00:00Z'));
  });

  test('starts a new day from the first run after Riyadh midnight', () => {
    expect(windowsOf(at('2026-11-26T22:00:00Z')).day).toEqual(
      span('2026-11-26T21:00:00Z', '2026-11-26T22:00:00Z')
    );
  });
});

describe('isFinished', () => {
  test('finishes the day only at the run at Riyadh midnight', () => {
    expect(isFinished(midnight)).toBe(true);
    expect(isFinished(noon)).toBe(false);
    expect(isFinished(windowsOf(at('2026-11-26T22:00:00Z')))).toBe(false);
  });
});

describe('nameOf', () => {
  test('picks one of the names by the random number', () => {
    expect(Option.getOrNull(nameOf('الأولى_الثانية', 0))).toBe('الأولى');
    expect(Option.getOrNull(nameOf('الأولى_الثانية', 0.99))).toBe('الثانية');
  });

  test('keeps the spaces inside a name', () => {
    expect(Option.getOrNull(nameOf('الأولى_أم محمد', 0.6))).toBe('أم محمد');
  });

  test('ignores extra underscores and spaces around a name', () => {
    expect(Option.getOrNull(nameOf('_ الأولى __الثانية _', 0.6))).toBe('الثانية');
  });

  test('gives no name when none is set', () => {
    expect(Option.isNone(nameOf('', 0.5))).toBe(true);
    expect(Option.isNone(nameOf(' _ _', 0.5))).toBe(true);
  });
});

describe('toCount', () => {
  test('rounds a sampled count to a whole one', () => {
    expect(toCount(7.6)).toBe(8);
    expect(toCount(7.4)).toBe(7);
  });

  test('never gives a negative or an endless count', () => {
    expect(toCount(-3)).toBe(0);
    expect(toCount(Number.NaN)).toBe(0);
    expect(toCount(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('timesAccusativeLabel', () => {
  test.each([
    [1, 'مرة واحدة'],
    [2, 'مرتين'],
    [3, '٣ مرات'],
    [10, '١٠ مرات'],
    [11, '١١ مرة'],
    [24, '٢٤ مرة'],
    [100, '١٠٠ مرة'],
    [103, '١٠٣ مرات'],
    [111, '١١١ مرة'],
  ])('counts %i times as %s', (n, label) => {
    expect(timesAccusativeLabel(n)).toBe(label);
  });
});

describe('countryLabel', () => {
  test.each([
    ['SA', 'السعودية'],
    ['US', 'أمريكا'],
    ['PS', 'فلسطين'],
    ['MM', 'ميانمار'],
    ['CD', 'الكونغو الديمقراطية'],
    ['CN', 'الصين'],
  ])('gives %s the short name readers say, %s', (code, name) => {
    expect(Option.getOrNull(countryLabel(code))).toBe(name);
  });

  test('names any other country in Arabic', () => {
    expect(Option.getOrNull(countryLabel('EG'))).toBe('مصر');
  });

  test('names a country with no diacritics', () => {
    expect(Option.getOrNull(countryLabel('OM'))).toBe('عمان');
  });

  test.each(['XX', 'T1', 'XA', 'ZZ', 'QO', '', 'sa'])(
    'names no country for %p, a code Cloudflare gives without one',
    (code) => {
      expect(Option.isNone(countryLabel(code))).toBe(true);
    }
  );
});

describe('pageLabel', () => {
  test('names the home page', () => {
    expect(Option.getOrNull(pageLabel('/'))).toBe('الرئيسية');
  });

  test('names a section and a dhikr in it by the section', () => {
    expect(Option.getOrNull(pageLabel('/al-sabah-wa-al-masa/'))).toBe('الصباح والمساء');
    expect(Option.getOrNull(pageLabel('/al-sabah-wa-al-masa/ayat-al-kursi/'))).toBe(
      'الصباح والمساء'
    );
  });

  test('names a guide and a hadith in it by the guide', () => {
    expect(Option.getOrNull(pageLabel('/sunan-al-jumuah/'))).toBe('سنن الجمعة');
    expect(Option.getOrNull(pageLabel('/al-tibb-al-nabawi/al-asal/'))).toBe('الطب النبوي');
  });

  test('names no other page', () => {
    expect(Option.isNone(pageLabel('/wp-login.php'))).toBe(true);
    expect(Option.isNone(pageLabel('/al-sabah-wa-al-masa/a/b/'))).toBe(true);
    expect(Option.isNone(pageLabel('al-sabah-wa-al-masa/'))).toBe(true);
  });
});

describe('sourceLine', () => {
  test('says nothing for an hour with no one, or with few from X', () => {
    expect(Option.isNone(sourceLine(0, 0))).toBe(true);
    expect(Option.isNone(sourceLine(10, 5))).toBe(true);
    expect(Option.isNone(sourceLine(2, 1))).toBe(true);
  });

  test.each([
    [1, 1, 'جاء من إكس'],
    [2, 2, 'كلاهما من إكس'],
    [5, 5, 'كلهم من إكس'],
    [5, 6, 'كلهم من إكس'],
    [10, 6, 'أغلبهم من إكس'],
  ])('says, for %i readers with %i from X, %s', (visits, fromX, line) => {
    expect(Option.getOrNull(sourceLine(visits, fromX))).toBe(line);
  });
});

describe('reportText', () => {
  test('gives the last hour, today so far, and the same hour a day before', () => {
    expect(reportText(noon, totalsWith({ hour: 18, day: 342, hourBefore: 7 }), first)).toBe(
      '<b>الأولى</b> 🌻\n\n<b>١٨ ذاكرا</b> في آخر ساعة، و<b>٣٤٢</b> اليوم\n↑ أمس في مثل هذه الساعة: ٧ ذاكرين\nكتب الله أجرك\n\nهنيئا لك هذا الأجر'
    );
  });

  test('points down for an hour quieter than the day before, and not at all for an equal one', () => {
    expect(reportText(noon, totalsWith({ hour: 1, day: 9, hourBefore: 2 }), first)).toContain(
      '\n↓ أمس في مثل هذه الساعة: ذاكران\n'
    );
    expect(reportText(noon, totalsWith({ hour: 4, day: 9, hourBefore: 4 }), first)).toContain(
      '\nأمس في مثل هذه الساعة: ٤ ذاكرين\n'
    );
  });

  test('compares a quiet hour with a busy one a day before', () => {
    expect(reportText(noon, totalsWith({ day: 6, hourBefore: 1 }), first)).toContain(
      '<b>لا أحد</b> في آخر ساعة، و<b>٦ ذاكرين</b> اليوم\n↓ أمس في مثل هذه الساعة: ذاكر واحد\n'
    );
  });

  test('leaves out the comparison when both hours had no one', () => {
    expect(reportText(noon, totalsWith({}), first)).toBe(
      '<b>الأولى</b> 🌻\n\n<b>لا أحد</b> في آخر ساعة، و<b>لا أحد</b> اليوم\nكتب الله أجرك\n\nهنيئا لك هذا الأجر'
    );
  });

  test('names one and two in words', () => {
    expect(reportText(noon, totalsWith({ hour: 1, day: 9 }), first)).toContain(
      '<b>ذاكر واحد</b> في آخر ساعة، و<b>٩</b> اليوم'
    );
    expect(reportText(noon, totalsWith({ hour: 2, day: 9 }), first)).toContain(
      '<b>ذاكران</b> في آخر ساعة، و<b>٩</b> اليوم'
    );
  });

  test('says when most of the hour came from X', () => {
    expect(reportText(noon, totalsWith({ hour: 63, day: 222, hourFromX: 40 }), first)).toContain(
      '\n↑ أمس في مثل هذه الساعة: لا أحد\nأغلبهم من إكس\nكتب الله أجرك'
    );
  });

  test('calls the total of a finished day yesterday, against the day before it', () => {
    expect(reportText(midnight, totalsWith({ hour: 3, day: 412, dayBefore: 301 }), first)).toBe(
      '<b>الأولى</b> 🌻\n\n<b>٣ ذاكرين</b> في آخر ساعة، و<b>٤١٢</b> أمس\n↑ أول أمس: ٣٠١ ذاكر\nكتب الله أجرك\n\nهنيئا لك هذا الأجر'
    );
  });

  test('compares no hour at midnight, only the day', () => {
    const text = reportText(
      midnight,
      totalsWith({ hour: 3, day: 3, hourBefore: 9, hourFromX: 3 }),
      first
    );
    expect(text).not.toContain('في مثل هذه الساعة');
    expect(text).not.toContain('كلهم');
  });

  test('uses the site name when no name is set', () => {
    expect(reportText(noon, totalsWith({ hour: 1, day: 2 }), Option.none())).toMatch(
      /^<b>وردي<\/b> 🌻/u
    );
  });

  test('escapes a name that looks like markup', () => {
    expect(reportText(noon, totalsWith({ hour: 1, day: 2 }), Option.some('<i>&'))).toContain(
      '<b>&lt;i&gt;&amp;</b>'
    );
  });

  test('carries no diacritics', () => {
    expect(reportText(midnight, totalsWith({ hour: 18, day: 342 }), Option.none())).not.toMatch(
      /[ً-ْ]/u
    );
  });
});

describe('dueOf', () => {
  test('sends only the hourly report at minute 00, at every hour', () => {
    for (const time of ['2026-12-07T11:00:00Z', '2026-12-28T18:00:00Z', '2026-12-28T20:00:00Z']) {
      const due = dueOf(at(time));
      expect(due.hour).toBe(true);
      expect(Option.isNone(due.day)).toBe(true);
      expect(Option.isNone(due.week)).toBe(true);
      expect(Option.isNone(due.month)).toBe(true);
    }
  });

  test('sends nothing at minute 30 of any other hour', () => {
    const due = dueOf(at('2026-12-28T11:30:00Z'));
    expect(due.hour).toBe(false);
    expect(Option.isNone(due.day)).toBe(true);
    expect(Option.isNone(due.week)).toBe(true);
    expect(Option.isNone(due.month)).toBe(true);
  });

  test('sends the day at 21:30 in Riyadh, the 24 hours up to 21:00 against the 24 before', () => {
    expect(DAY_HOUR).toBe(21);
    expect(SUMMARY_MINUTE).toBe(30);
    expect(Option.getOrNull(dueOf(at('2026-12-03T18:30:00Z')).day)).toEqual({
      window: span('2026-12-02T18:00:00Z', '2026-12-03T18:00:00Z'),
      before: span('2026-12-01T18:00:00Z', '2026-12-02T18:00:00Z'),
    });
    expect(Option.isNone(dueOf(at('2026-12-03T18:00:00Z')).day)).toBe(true);
    expect(Option.isNone(dueOf(at('2026-12-03T19:30:00Z')).day)).toBe(true);
  });

  test('sends the week at 22:30 in Riyadh on the 7th, 14th, 21st, and 28th', () => {
    expect(WEEK_HOUR).toBe(22);
    expect(WEEK_DAYS).toEqual([7, 14, 21, 28]);
    for (const date of ['07', '14', '21', '28']) {
      expect(Option.isSome(dueOf(at(`2026-12-${date}T19:30:00Z`)).week)).toBe(true);
    }
    expect(Option.isNone(dueOf(at('2026-12-08T19:30:00Z')).week)).toBe(true);
    expect(Option.isNone(dueOf(at('2026-12-07T19:00:00Z')).week)).toBe(true);
  });

  test('gives the week the seven days up to 22:00, against the seven before', () => {
    expect(Option.getOrNull(dueOf(at('2026-12-07T19:30:00Z')).week)).toEqual({
      window: span('2026-11-30T19:00:00Z', '2026-12-07T19:00:00Z'),
      before: span('2026-11-23T19:00:00Z', '2026-11-30T19:00:00Z'),
    });
  });

  test('sends the month at 23:30 in Riyadh on the 28th, the 28 days up to 23:00', () => {
    expect(MONTH_HOUR).toBe(23);
    expect(MONTH_DAY).toBe(28);
    expect(Option.getOrNull(dueOf(at('2026-12-28T20:30:00Z')).month)).toEqual(
      span('2026-11-30T20:00:00Z', '2026-12-28T20:00:00Z')
    );
    expect(Option.isNone(dueOf(at('2026-12-27T20:30:00Z')).month)).toBe(true);
    expect(Option.isNone(dueOf(at('2026-12-28T20:00:00Z')).month)).toBe(true);
  });

  test('sends each report in a run of its own', () => {
    for (const time of ['18', '19', '20'].flatMap((hour) => [`${hour}:00`, `${hour}:30`])) {
      const due = dueOf(at(`2026-12-28T${time}:00Z`));
      const reports = [
        due.hour,
        Option.isSome(due.day),
        Option.isSome(due.week),
        Option.isSome(due.month),
      ].filter(Boolean);
      expect(reports.length).toBe(1);
    }
  });

  test('wakes at minute 00 and 30 of every hour', async () => {
    const config = await Bun.file(`${import.meta.dir}/wrangler.toml`).text();
    expect(config).toContain('crons = ["0,30 * * * *"]');
  });

  test('keeps the month inside what Cloudflare keeps', () => {
    const month = Option.getOrThrow(dueOf(at('2026-12-28T20:30:00Z')).month);
    expect(month.to.getTime() - month.from.getTime()).toBeLessThanOrEqual(30 * 86_400_000);
  });
});

describe('monthLabel', () => {
  test('names the month the window ends in, in Riyadh', () => {
    expect(monthLabel(span('2026-11-30T20:00:00Z', '2026-12-28T20:00:00Z'))).toBe('ديسمبر');
    expect(monthLabel(span('2027-01-31T20:00:00Z', '2027-02-28T20:00:00Z'))).toBe('فبراير');
  });
});

describe('dayText', () => {
  test('gives the readers of the last 24 hours against the 24 before, and sums them up', () => {
    const details = summaryWith({
      countries: [
        { key: 'SA', count: 133 },
        { key: 'US', count: 33 },
        { key: 'SG', count: 12 },
        { key: 'DE', count: 7 },
      ],
      pages: [
        { key: '/', count: 154 },
        { key: '/sunan-al-jumuah/', count: 7 },
        { key: '/al-taam-wa-al-sharab/', count: 3 },
        { key: '/al-taam-wa-al-sharab/bismillah/', count: 2 },
      ],
      sources: [
        { key: 'إكس', count: 87 },
        { key: 'إنستغرام', count: 9 },
      ],
      shares: 4,
      posters: 22,
    });
    expect(dayText(224, 301, details, first)).toBe(
      [
        '<b>الأولى</b> 🌙',
        '',
        '<b>٢٢٤ ذاكرا</b> في آخر ٢٤ ساعة',
        '↓ الـ٢٤ ساعة التي قبلها: ٣٠١ ذاكر',
        '',
        '🌍 السعودية ١٣٣، أمريكا ٣٣، سنغافورة ١٢، ألمانيا ٧',
        '🚪 الرئيسية ١٥٤، سنن الجمعة ٧، الطعام والشراب ٥',
        '🔗 إكس ٨٧، إنستغرام ٩، متصفح ١٢٨',
        '📨 شاركوه ٤ مرات',
        '🖼 فتح الملصق ٢٢ مرة',
        'كتب الله أجرك',
        '',
        'هنيئا لك هذا الأجر',
      ].join('\n')
    );
  });

  test('leaves out a country it cannot name, and adds no others', () => {
    const details = summaryWith({
      countries: [
        { key: 'XX', count: 3 },
        { key: 'SA', count: 2 },
      ],
    });
    expect(dayText(5, 0, details, first)).toContain('\n🌍 السعودية ٢\n');
  });

  test('names every country up to the limit', () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const codes = letters
      .flatMap((one) => letters.map((other) => `${one}${other}`))
      .filter((code, index, all) => {
        const name = Option.getOrNull(countryLabel(code));
        return (
          name !== null &&
          all.findIndex((one) => Option.getOrNull(countryLabel(one)) === name) === index
        );
      })
      .slice(0, COUNTRY_LIMIT + 1);
    const details = summaryWith({ countries: codes.map((key) => ({ key, count: 1 })) });
    const text = dayText(codes.length, 0, details, first);
    const line = text.split('\n').find((part) => part.startsWith('🌍')) ?? '';
    expect(codes.length).toBe(COUNTRY_LIMIT + 1);
    expect(line.match(/١/gu)?.length).toBe(COUNTRY_LIMIT);
  });

  test('ends the sources with the readers none named, as a browser', () => {
    const details = summaryWith({ sources: [{ key: 'إكس', count: 4 }] });
    expect(dayText(10, 0, details, first)).toContain('\n🔗 إكس ٤، متصفح ٦\n');
  });

  test('names every source with readers, not only the first three', () => {
    const details = summaryWith({
      sources: [
        { key: 'إكس', count: 4 },
        { key: 'سناب شات', count: 3 },
        { key: 'تيك توك', count: 2 },
        { key: 'تيليجرام', count: 1 },
      ],
    });
    expect(dayText(10, 0, details, first)).toContain(
      '\n🔗 إكس ٤، سناب شات ٣، تيك توك ٢، تيليجرام ١\n'
    );
  });

  test('leaves out each empty part of the summary', () => {
    const details = summaryWith({
      posters: 2,
      pages: [{ key: '/wp-login.php', count: 9 }],
      countries: [{ key: 'XX', count: 5 }],
      sources: [{ key: 'إكس', count: 0 }],
    });
    const text = dayText(5, 0, details, first);
    expect(text).toContain('\n\n🖼 فتح الملصق مرتين\nكتب الله أجرك');
    expect(text).not.toContain('🌍');
    expect(text).not.toContain('🚪');
    expect(text).not.toContain('🔗');
  });

  test('sums up nothing for a day with no one', () => {
    expect(dayText(0, 0, summaryWith({}), first)).toBe(
      '<b>الأولى</b> 🌙\n\n<b>لا أحد</b> في آخر ٢٤ ساعة\nكتب الله أجرك\n\nهنيئا لك هذا الأجر'
    );
  });

  test('carries no diacritics', () => {
    const details = summaryWith({
      countries: [
        { key: 'EG', count: 3 },
        { key: 'OM', count: 1 },
      ],
      pages: [{ key: '/', count: 3 }],
      sources: [
        { key: 'إكس', count: 1 },
        { key: QAFIYAH_NAME, count: 1 },
      ],
      shares: 2,
      posters: 3,
    });
    expect(dayText(342, 300, details, Option.none())).not.toMatch(/[ً-ْ]/u);
  });
});

describe('monthText', () => {
  test('gives the readers of the month by its name, with no month to compare', () => {
    const details = summaryWith({
      countries: [{ key: 'SA', count: 400 }],
      sources: [{ key: 'إكس', count: 100 }],
    });
    expect(monthText(806, 'نوفمبر', details, first)).toBe(
      [
        '<b>الأولى</b> 🗓',
        '',
        '<b>٨٠٦ ذاكرين</b> في شهر نوفمبر',
        '',
        '🌍 السعودية ٤٠٠',
        '🔗 إكس ١٠٠، متصفح ٧٠٦',
        'كتب الله أجرك',
        '',
        'هنيئا لك هذا الأجر',
      ].join('\n')
    );
  });

  test('carries no diacritics in any month name', () => {
    for (const month of ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']) {
      const label = monthLabel(span(`2026-${month}-01T00:00:00Z`, `2026-${month}-28T00:00:00Z`));
      expect(monthText(5, label, summaryWith({}), Option.none())).not.toMatch(/[ً-ْ]/u);
    }
  });
});

describe('appOf', () => {
  test.each<readonly [string, SourceId]>([
    [X_APP, 'X'],
    ['Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 musical_ly_2023', 'TikTok'],
    ['Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]', 'Facebook'],
    ['Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 Snapchat/13.20.0.43', 'Snapchat'],
  ])('names the app of an in-app browser, %#', (agent, id) => {
    expect(Option.getOrNull(appOf(agent))).toBe(id);
  });

  test('names no app for the device browser', () => {
    expect(Option.isNone(appOf(SAFARI))).toBe(true);
  });
});

describe('tagOf', () => {
  test('reads the tag the owner puts in a link', () => {
    expect(Option.getOrNull(tagOf('?ref=whatsapp-group'))).toBe('whatsapp-group');
    expect(Option.getOrNull(tagOf('?w=m&ref=%D9%82%D9%86%D8%A7%D8%A9'))).toBe('قناة');
  });

  test('trims a tag and cuts a long one', () => {
    expect(Option.getOrNull(tagOf('?ref=+one+'))).toBe('one');
    expect(Option.getOrNull(tagOf(`?ref=${'ا'.repeat(40)}`))).toBe('ا'.repeat(30));
  });

  test('reads no tag from a link with none, or an empty one', () => {
    expect(Option.isNone(tagOf('?utm_source=snapchat'))).toBe(true);
    expect(Option.isNone(tagOf('?ref='))).toBe(true);
    expect(Option.isNone(tagOf(''))).toBe(true);
  });
});

describe('platformOf', () => {
  test('names the app that added its own source to the link', () => {
    expect(Option.getOrNull(platformOf('?utm_medium=social&utm_source=snapchat'))).toBe('سناب شات');
    expect(Option.getOrNull(platformOf('?utm_source=Instagram'))).toBe('إنستغرام');
  });

  test('names Facebook or Instagram for a link Meta marked', () => {
    expect(Option.getOrNull(platformOf('?fbclid=PAZXh0bgNhZW0CMTEA'))).toBe('فيسبوك أو إنستغرام');
  });

  test('names nothing for a source it does not know', () => {
    expect(Option.isNone(platformOf('?utm_source=newsletter'))).toBe(true);
    expect(Option.isNone(platformOf('?w=m'))).toBe(true);
  });
});

describe('uniqueReadersOf', () => {
  test('counts a reader once for each address and agent', () => {
    const rows = [readerAt('192.0.2.1'), readerAt('192.0.2.1'), readerAt('192.0.2.1', X_APP)];
    expect(uniqueReadersOf(rows)).toEqual([readerAt('192.0.2.1'), readerAt('192.0.2.1', X_APP)]);
  });

  test('keeps the source a reader had on another day', () => {
    const tagged = readerAt('192.0.2.1', SAFARI, 'SA', Option.some('channel'));
    expect(uniqueReadersOf([readerAt('192.0.2.1'), tagged])).toEqual([tagged]);
  });
});

describe('windowReadersOf', () => {
  test('counts a reader once, and leaves out an address on a server network', () => {
    const sightings = sightingsWith({
      seen: [seenAt('192.0.2.1'), seenAt('192.0.2.1'), seenAt('198.51.100.7')],
      servers: ['198.51.100.7'],
    });
    expect(windowReadersOf(sightings)).toEqual([readerAt('192.0.2.1')]);
  });

  test('names a source by the tag first, then قافية, then the app, then the link', () => {
    const sightings = sightingsWith({
      seen: [
        seenAt('192.0.2.1', X_APP),
        seenAt('192.0.2.2', X_APP),
        seenAt('192.0.2.3', X_APP),
        seenAt('192.0.2.4'),
        seenAt('192.0.2.5'),
      ],
      tagged: [
        { ip: '192.0.2.1', agent: X_APP, query: '?utm_source=snapchat' },
        { ip: '192.0.2.1', agent: X_APP, query: '?ref=channel' },
        { ip: '192.0.2.4', agent: SAFARI, query: '?utm_source=snapchat' },
      ],
      fromQafiyah: [{ ip: '192.0.2.2', agent: X_APP }],
    });
    expect(windowReadersOf(sightings).map((reader) => Option.getOrNull(reader.source))).toEqual([
      'channel',
      QAFIYAH_NAME,
      'إكس',
      'سناب شات',
      null,
    ]);
  });

  test('takes no source from a link opened by someone it does not count', () => {
    const sightings = sightingsWith({
      seen: [seenAt('192.0.2.1')],
      tagged: [{ ip: '198.51.100.7', agent: SAFARI, query: '?ref=channel' }],
      fromQafiyah: [{ ip: '198.51.100.8', agent: SAFARI }],
    });
    expect(windowReadersOf(sightings)).toEqual([readerAt('192.0.2.1')]);
  });
});

describe('daysOf', () => {
  test('splits a window into days, so Cloudflare does not sample it', () => {
    expect(daysOf(span('2026-12-01T19:00:00Z', '2026-12-04T19:00:00Z'))).toEqual([
      span('2026-12-01T19:00:00Z', '2026-12-02T19:00:00Z'),
      span('2026-12-02T19:00:00Z', '2026-12-03T19:00:00Z'),
      span('2026-12-03T19:00:00Z', '2026-12-04T19:00:00Z'),
    ]);
  });

  test('gives 28 days for a month', () => {
    expect(daysOf(span('2026-11-30T20:00:00Z', '2026-12-28T20:00:00Z')).length).toBe(28);
  });
});

describe('totalsOf', () => {
  test('counts the readers of each window, and those of the hour who came from X', () => {
    expect(
      totalsOf({
        hour: [readerAt('192.0.2.1', X_APP), readerAt('192.0.2.2')],
        day: [readerAt('192.0.2.1', X_APP), readerAt('192.0.2.2'), readerAt('192.0.2.3')],
        hourBefore: [readerAt('192.0.2.4')],
        dayBefore: [],
      })
    ).toEqual({ hour: 2, day: 3, hourBefore: 1, dayBefore: 0, hourFromX: 1 });
  });
});

describe('detailsOf', () => {
  test('counts each reader once in a country', () => {
    const readers = [
      readerAt('192.0.2.1'),
      readerAt('192.0.2.2'),
      readerAt('192.0.2.3', SAFARI, 'EG'),
    ];
    expect(detailsOf(readers, signalsWith({})).countries).toEqual([
      { key: 'SA', count: 2 },
      { key: 'EG', count: 1 },
    ]);
  });

  test('counts each reader once by the source it came from', () => {
    const readers = [
      readerAt('192.0.2.1', SAFARI, 'SA', Option.some('إكس')),
      readerAt('192.0.2.2', SAFARI, 'SA', Option.some('إكس')),
      readerAt('192.0.2.3'),
    ];
    expect(detailsOf(readers, signalsWith({})).sources).toEqual([{ key: 'إكس', count: 2 }]);
  });

  test('keeps the pages, shares, posters, and problems as Cloudflare gave them', () => {
    const signals = signalsWith({
      pages: [{ key: '/', count: 4 }],
      shares: 3,
      posters: 2,
      missing: [{ key: '/karb/', count: 3 }],
      failures: 1,
    });
    expect(detailsOf([], signals)).toEqual({
      countries: [],
      pages: [{ key: '/', count: 4 }],
      sources: [],
      shares: 3,
      posters: 2,
      missing: [{ key: '/karb/', count: 3 }],
      failures: 1,
    });
  });
});

describe('weekText', () => {
  test('gives the readers of the week against the week before, and sums it up', () => {
    const details = summaryWith({
      countries: [{ key: 'SA', count: 150 }],
      pages: [{ key: '/', count: 190 }],
      sources: [{ key: 'إكس', count: 50 }],
      shares: 11,
    });
    expect(weekText(238, 33, details, first)).toBe(
      [
        '<b>الأولى</b> 📅',
        '',
        '<b>٢٣٨ ذاكرا</b> هذا الأسبوع',
        '↑ الأسبوع الذي قبله: ٣٣ ذاكرا',
        '',
        '🌍 السعودية ١٥٠',
        '🚪 الرئيسية ١٩٠',
        '🔗 إكس ٥٠، متصفح ١٨٨',
        '📨 شاركوه ١١ مرة',
        'كتب الله أجرك',
        '',
        'هنيئا لك هذا الأجر',
      ].join('\n')
    );
  });

  test('leaves out the comparison and the summary for two weeks with no one', () => {
    expect(weekText(0, 0, summaryWith({}), Option.none())).toBe(
      '<b>وردي</b> 📅\n\n<b>لا أحد</b> هذا الأسبوع\nكتب الله أجرك\n\nهنيئا لك هذا الأجر'
    );
  });

  test('carries no diacritics', () => {
    const details = summaryWith({ countries: [{ key: 'OM', count: 1 }], shares: 1 });
    expect(weekText(5, 4, details, Option.none())).not.toMatch(/[ً-ْ]/u);
  });
});

describe('alertText', () => {
  test('sends no alert for a day with no problem', () => {
    expect(Option.isNone(alertText(summaryWith({})))).toBe(true);
  });

  test('leaves out a missing page asked for fewer than 3 times', () => {
    expect(Option.isNone(alertText(summaryWith({ missing: [{ key: '/karb/', count: 2 }] })))).toBe(
      true
    );
  });

  test('names one missing page', () => {
    expect(
      Option.getOrNull(alertText(summaryWith({ missing: [{ key: '/karb/', count: 3 }] })))
    ).toBe('<b>وردي</b> 🔧\n\nلم يجد الزوار اليوم هذا الرابط:\n• ٣ مرات: <code>/karb/</code>');
  });

  test('names two missing pages', () => {
    const missing = [
      { key: '/a/', count: 24 },
      { key: '/b/', count: 3 },
    ];
    expect(Option.getOrNull(alertText(summaryWith({ missing })))).toContain(
      'لم يجد الزوار اليوم هذين الرابطين:\n• ٢٤ مرة: <code>/a/</code>\n• ٣ مرات: <code>/b/</code>'
    );
  });

  test('names three or more missing pages', () => {
    const missing = [
      { key: '/a/', count: 5 },
      { key: '/b/', count: 4 },
      { key: '/c/', count: 3 },
    ];
    expect(Option.getOrNull(alertText(summaryWith({ missing })))).toContain(
      'لم يجد الزوار اليوم هذه الروابط:'
    );
  });

  test('says when the site answered with an error, alone or after the missing pages', () => {
    expect(Option.getOrNull(alertText(summaryWith({ failures: 1 })))).toBe(
      '<b>وردي</b> 🔧\n\nأجاب الموقع اليوم بخطأ مرة واحدة'
    );
    expect(
      Option.getOrNull(
        alertText(summaryWith({ failures: 2, missing: [{ key: '/karb/', count: 3 }] }))
      )
    ).toContain('<code>/karb/</code>\nوأجاب الموقع بخطأ مرتين');
  });

  test('escapes and shortens a long path', () => {
    const text = Option.getOrNull(
      alertText(summaryWith({ missing: [{ key: `/<b>${'x'.repeat(80)}`, count: 3 }] }))
    );
    expect(text).toContain(`<code>/&lt;b&gt;${'x'.repeat(56)}…</code>`);
  });
});

describe('isSilent', () => {
  test('silences an hour with no visits', () => {
    expect(isSilent(0, false)).toBe(true);
  });

  test('rings for an hour with visits', () => {
    expect(isSilent(5, false)).toBe(false);
  });

  test('silences a run asked to be silent', () => {
    expect(isSilent(5, true)).toBe(true);
  });
});
