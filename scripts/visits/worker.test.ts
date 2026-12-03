import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TAPS_PATH } from '../../src/lib/site.ts';
import worker from './worker.ts';

const ENV = {
  CLOUDFLARE_API_TOKEN: 'analytics-token',
  CLOUDFLARE_ZONE_ID: 'zone',
  TELEGRAM_BOT_TOKEN: 'bot-token',
  TELEGRAM_CHAT_ID: '1',
};

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

const SENDS = [
  {
    clientIP: '192.0.2.1',
    clientRequestQuery: '?n=1&p=%2Fal-sabah-wa-al-masa%2F',
  },
  {
    clientIP: '192.0.2.2',
    clientRequestQuery: '?n=2&p=%2Find-al-nawm%2Fayat-al-kursi%2F',
  },
];

type Asked = { readonly from: string; readonly to: string };

type Answer = 'taps' | 'no taps' | 'refused' | 'errors';

let sent: Array<{ readonly text: string; readonly silent: boolean }> = [];
let tapQueries: Array<ReadonlyArray<Asked>> = [];
let answer: Answer = 'taps';
const realFetch = globalThis.fetch;

const aliasesOf = (query: string) =>
  [...query.matchAll(/(\w+): httpRequestsAdaptive(?:Groups)?\(/gu)].map(([, alias]) => alias ?? '');

const windowsAsked = (query: string): ReadonlyArray<Asked> =>
  [
    ...query.matchAll(
      /day\d+: httpRequestsAdaptive\(limit: 10000, filter: \{ datetime_geq: "([^"]+)", datetime_lt: "([^"]+)"/gu
    ),
  ].map(([, from, to]) => ({ from: from ?? '', to: to ?? '' }));

const rowsOf = (alias: string, query: string): ReadonlyArray<unknown> => {
  if (query.includes(TAPS_PATH)) {
    if (alias.endsWith('Servers') || answer === 'no taps') return [];
    return alias.endsWith('Sampling') ? [{ avg: { sampleInterval: 2 } }] : SENDS;
  }
  if (alias === 'pages') return [{ sum: { visits: 3 }, dimensions: { clientRequestPath: '/' } }];
  if (['shares', 'posters', 'failures'].includes(alias)) return [{ count: 0 }];
  if (alias === 'missing' || /(?:Servers|Tagged|FromQafiyah|Traced)$/u.test(alias)) return [];
  return [
    {
      count: 1,
      dimensions: { clientIP: '192.0.2.9', userAgent: IPHONE_SAFARI, clientCountryName: 'SA' },
    },
  ];
};

const cloudflare = (body: string): Response => {
  const { query } = JSON.parse(body) as { query: string };
  if (query.includes(TAPS_PATH)) {
    tapQueries.push(windowsAsked(query));
    if (answer === 'refused') return new Response('', { status: 500 });
    if (answer === 'errors')
      return Response.json({ data: null, errors: [{ message: 'unknown field' }] });
  }
  const zone = Object.fromEntries(aliasesOf(query).map((alias) => [alias, rowsOf(alias, query)]));
  return Response.json({ data: { viewer: { zones: [zone] } }, errors: null });
};

beforeEach(() => {
  sent = [];
  tapQueries = [];
  answer = 'taps';
  globalThis.fetch = Object.assign(
    (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      const url = input instanceof Request ? input.url : input.toString();
      const body = typeof init?.body === 'string' ? init.body : '';
      if (url.startsWith('https://api.telegram.org/')) {
        const message = JSON.parse(body) as { text: string; disable_notification: boolean };
        sent.push({ text: message.text, silent: message.disable_notification });
        return Promise.resolve(Response.json({ ok: true }));
      }
      if (url === 'https://api.cloudflare.com/client/v4/graphql')
        return Promise.resolve(cloudflare(body));
      return Promise.reject(new Error(`unexpected request to ${url}`));
    },
    { preconnect: realFetch.preconnect }
  );
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const runAt = (iso: string) => worker.scheduled({ scheduledTime: Date.parse(iso) }, ENV);

const DAY = 86_400_000;

const days = (from: string, count: number): Array<Asked> =>
  Array.from({ length: count }, (_, index) => ({
    from: new Date(Date.parse(from) + index * DAY).toISOString(),
    to: new Date(Date.parse(from) + (index + 1) * DAY).toISOString(),
  }));

const tapsLineOf = (text: string) => text.split('\n').find((line) => line.startsWith('📿'));

describe('the hourly report', () => {
  test('asks the taps of the hour it reports, and gives their sum and each section', async () => {
    await runAt('2026-12-03T12:00:00Z');
    expect(tapQueries).toEqual([
      [{ from: '2026-12-03T11:00:00.000Z', to: '2026-12-03T12:00:00.000Z' }],
    ]);
    expect(sent).toHaveLength(1);
    expect(tapsLineOf(sent[0]!.text)).toBe(
      '📿 ضغطوا زر العدّ ٦ مرات: عند النوم ٤، الصباح والمساء ٢'
    );
  });

  test('leaves the line out of an hour with no taps', async () => {
    answer = 'no taps';
    await runAt('2026-12-03T12:00:00Z');
    expect(sent).toHaveLength(1);
    expect(tapsLineOf(sent[0]!.text)).toBeUndefined();
  });

  test('still goes with its readers when Cloudflare refuses the taps, and says it could not count them', async () => {
    answer = 'refused';
    await runAt('2026-12-03T12:00:00Z');
    expect(tapQueries).toHaveLength(3);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.text).toContain('<b>ذاكر واحد</b> في آخر ساعة');
    expect(tapsLineOf(sent[0]!.text)).toBe('📿 تعذّر عدّ ضغطات زر العدّ');
  }, 20_000);

  test('still goes when Cloudflare answers the taps with an error', async () => {
    answer = 'errors';
    await runAt('2026-12-03T12:00:00Z');
    expect(sent).toHaveLength(1);
    expect(tapsLineOf(sent[0]!.text)).toBe('📿 تعذّر عدّ ضغطات زر العدّ');
  });

  test('asks no taps at half past, when no summary is due', async () => {
    await runAt('2026-12-03T12:30:00Z');
    expect([tapQueries, sent]).toEqual([[], []]);
  });
});

describe('the daily report', () => {
  test('asks the taps of its 24 hours in one day, and sums them', async () => {
    await runAt('2026-12-03T18:30:00Z');
    expect(tapQueries).toEqual([days('2026-12-02T18:00:00.000Z', 1)]);
    expect(sent).toHaveLength(1);
    expect(tapsLineOf(sent[0]!.text)).toBe(
      '📿 ضغطوا زر العدّ ٦ مرات: عند النوم ٤، الصباح والمساء ٢'
    );
  });

  test('still goes when Cloudflare refuses the taps', async () => {
    answer = 'refused';
    await runAt('2026-12-03T18:30:00Z');
    expect(sent).toHaveLength(1);
    expect(sent[0]!.text).toContain('🌙');
    expect(tapsLineOf(sent[0]!.text)).toBe('📿 تعذّر عدّ ضغطات زر العدّ');
  }, 20_000);
});

describe('the weekly report', () => {
  test('asks each of its 7 days in one request, and sums them', async () => {
    await runAt('2026-12-07T19:30:00Z');
    expect(tapQueries).toEqual([days('2026-11-30T19:00:00.000Z', 7)]);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.text).toContain('📅');
    expect(tapsLineOf(sent[0]!.text)).toBe(
      '📿 ضغطوا زر العدّ ٤٢ مرة: عند النوم ٢٨، الصباح والمساء ١٤'
    );
  });
});

describe('the monthly report', () => {
  test('asks each of its 28 days, at most 10 a request, with no day missed or asked twice, and sums them', async () => {
    await runAt('2026-12-28T20:30:00Z');
    expect(tapQueries.map((asked) => asked.length)).toEqual([10, 10, 8]);
    expect(tapQueries.flat()).toEqual(days('2026-11-30T20:00:00.000Z', 28));
    expect(sent).toHaveLength(1);
    expect(sent[0]!.text).toContain('🗓');
    expect(tapsLineOf(sent[0]!.text)).toBe(
      '📿 ضغطوا زر العدّ ١٦٨ مرة: عند النوم ١١٢، الصباح والمساء ٥٦'
    );
  });
});
