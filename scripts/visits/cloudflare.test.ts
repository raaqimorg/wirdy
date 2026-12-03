import { describe, expect, test } from 'bun:test';
import { Effect, Option } from 'effect';
import {
  SERVER_NETWORKS,
  decodeReaders,
  decodeSignals,
  decodeTaps,
  readersQueryOf,
  signalsQueryOf,
  tapsQueryOf,
} from './cloudflare.ts';
import { QAFIYAH_PATH } from './report.ts';
import { TAPS_PATH } from '../../src/lib/site.ts';

const failureOf = <A>(effect: Effect.Effect<A, Error>): Promise<string> =>
  Effect.runPromise(Effect.map(Effect.flip(effect), (error) => error.message));

const fixture = (name: string): Promise<unknown> =>
  Bun.file(`${import.meta.dir}/fixtures/${name}.json`).json();

const span = (from: string, to: string) => ({ from: new Date(from), to: new Date(to) });

const windows = {
  hour: span('2026-11-26T10:00:00Z', '2026-11-26T11:00:00Z'),
  day: span('2026-11-25T21:00:00Z', '2026-11-26T11:00:00Z'),
  hourBefore: span('2026-11-25T10:00:00Z', '2026-11-25T11:00:00Z'),
  dayBefore: span('2026-11-24T21:00:00Z', '2026-11-25T21:00:00Z'),
};

const zoneWith = (parts: Readonly<Record<string, unknown>>) => ({
  data: { viewer: { zones: [parts] } },
  errors: null,
});

const emptyWindow = (key: string) => ({
  [key]: [],
  [`${key}Servers`]: [],
  [`${key}Tagged`]: [],
  [`${key}FromQafiyah`]: [],
  [`${key}Traced`]: [],
});

const IPHONE_X =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/11.20';
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

describe('readersQueryOf', () => {
  const query = readersQueryOf(windows);

  test('asks the readers of each window by address and agent', () => {
    for (const alias of ['hour', 'day', 'hourBefore', 'dayBefore']) {
      expect(query).toContain(` ${alias}: httpRequestsAdaptiveGroups(limit: 10000, filter: {`);
    }
    expect(query).toContain('{ count dimensions { clientIP userAgent clientCountryName } }');
  });

  test('asks the hour, and the same hour a day before', () => {
    expect(query).toContain(
      'hour: httpRequestsAdaptiveGroups(limit: 10000, filter: { datetime_geq: "2026-11-26T10:00:00.000Z", datetime_lt: "2026-11-26T11:00:00.000Z"'
    );
    expect(query).toContain(
      'hourBefore: httpRequestsAdaptiveGroups(limit: 10000, filter: { datetime_geq: "2026-11-25T10:00:00.000Z", datetime_lt: "2026-11-25T11:00:00.000Z"'
    );
  });

  test('counts a page served, or the check for the service worker of a reader who opened a kept page', () => {
    expect(query).toContain(
      '{ OR: [{ edgeResponseContentTypeName: "html", edgeResponseStatus: 200 }, { clientRequestPath: "/service-worker.js", edgeResponseStatus_in: [200, 304] }] }'
    );
  });

  test('counts only readers, not bots', () => {
    expect(query).toContain('requestSource: "eyeball", verifiedBotCategory: ""');
    expect(query).toContain('{ userAgent_like: "Mozilla/5.0 (%" }');
    expect(query).toContain('{ userAgent_notlike: "%bot%" }');
    expect(query).toContain('{ userAgent_notlike: "%compatible;%" }');
  });

  test('leaves out an iPhone with a made-up WebKit, and an old Chrome on a computer, not on a phone or an Android tablet', () => {
    expect(query).toContain(
      '{ OR: [{ userAgent_notlike: "%iPhone%" }, { userAgent_like: "%AppleWebKit/605.1.15%" }] }'
    );
    expect(query).toContain(
      '{ OR: [{ userAgent_notlike: "%Chrome/__.%" }, { userAgent_like: "%Mobile%" }, { userAgent_like: "%Android%" }] }'
    );
  });

  test('asks which clients of each window fetched a file of the site or checked the service worker', () => {
    expect(query).toContain(' dayTraced: httpRequestsAdaptiveGroups(limit: 10000, filter: {');
    expect(query).toContain(
      '{ OR: [{ clientRequestPath_like: "/_astro/%" }, { clientRequestPath: "/service-worker.js" }] }, { edgeResponseStatus_in: [200, 304] }] }) { count dimensions { clientIP userAgent } }'
    );
  });

  test('asks the addresses on server networks in each window', () => {
    expect(query).toContain(
      'dayBeforeServers: httpRequestsAdaptive(limit: 10000, filter: { datetime_geq: "2026-11-24T21:00:00.000Z", datetime_lt: "2026-11-25T21:00:00.000Z", requestSource: "eyeball", verifiedBotCategory: "", clientAsn_in: ['
    );
    for (const alias of ['hourServers', 'dayServers', 'hourBeforeServers']) {
      expect(query).toContain(` ${alias}: httpRequestsAdaptive(`);
    }
    expect(query).toContain('"16509"');
    expect(query).toContain('"132203"');
  });

  test('asks a week and the week before it by the same names', () => {
    const weekly = readersQueryOf({
      week: { from: new Date('2026-11-19T21:00:00Z'), to: new Date('2026-11-26T21:00:00Z') },
      weekBefore: { from: new Date('2026-11-12T21:00:00Z'), to: new Date('2026-11-19T21:00:00Z') },
    });
    expect(weekly).toContain(' week: httpRequestsAdaptiveGroups(');
    expect(weekly).toContain(' weekBefore: httpRequestsAdaptiveGroups(');
    expect(weekly).toContain(
      'weekBeforeServers: httpRequestsAdaptive(limit: 10000, filter: { datetime_geq: "2026-11-12T21:00:00.000Z", datetime_lt: "2026-11-19T21:00:00.000Z"'
    );
  });

  test('asks the pages each window opened with a tag of where the link was shared', () => {
    expect(query).toContain(
      'dayTagged: httpRequestsAdaptive(limit: 10000, filter: { datetime_geq: "2026-11-25T21:00:00.000Z", datetime_lt: "2026-11-26T11:00:00.000Z", requestSource: "eyeball", verifiedBotCategory: "", edgeResponseContentTypeName: "html", AND: ['
    );
    expect(query).toContain(
      '{ OR: [{ clientRequestQuery_like: "%ref=%" }, { clientRequestQuery_like: "%utm_source=%" }, { clientRequestQuery_like: "%fbclid=%" }] }'
    );
    expect(query).toContain('{ clientIP userAgent clientRequestQuery }');
  });

  test('asks the readers each window had through the link on قافية, by its redirect', () => {
    expect(query).toContain(' dayFromQafiyah: httpRequestsAdaptiveGroups(limit: 10000, filter: {');
    expect(query).toContain(
      `{ edgeResponseStatus: 302 }, { clientRequestPath: "${QAFIYAH_PATH}" }] }) { count dimensions { clientIP userAgent } }`
    );
  });

  test('asks five things a window, so ten days stay within the 50 Cloudflare takes at once', () => {
    expect(query.match(/: httpRequestsAdaptive(?:Groups)?\(/gu)?.length).toBe(20);
  });

  test('takes the zone as a variable', () => {
    expect(query).toContain('zones(filter: { zoneTag: $zone })');
  });
});

describe('SERVER_NETWORKS', () => {
  test('leaves Cloudflare and Akamai in, which carry iCloud Private Relay and WARP', () => {
    expect(Object.keys(SERVER_NETWORKS)).not.toContain('13335');
    expect(Object.keys(SERVER_NETWORKS)).not.toContain('36183');
    expect(Object.keys(SERVER_NETWORKS)).not.toContain('20940');
  });

  test('names each network by a number', () => {
    for (const asn of Object.keys(SERVER_NETWORKS)) expect(asn).toMatch(/^[1-9]\d*$/u);
  });
});

describe('signalsQueryOf', () => {
  const query = signalsQueryOf(windows.day);

  test('asks the pages people opened first, by visits', () => {
    expect(query).toContain(
      'pages: httpRequestsAdaptiveGroups(limit: 200, orderBy: [sum_visits_DESC]'
    );
    expect(query).toContain('{ sum { visits } dimensions { clientRequestPath } }');
  });

  test('counts the link on قافية by a redirect the site serves', async () => {
    const redirects = await Bun.file(`${import.meta.dir}/../../public/_redirects`).text();
    expect(redirects.split('\n')).toContain(`${QAFIYAH_PATH} / 302`);
  });

  test('counts the link previews iMessage and WhatsApp make on the phone that shares', () => {
    expect(query).toContain(
      'shares: httpRequestsAdaptiveGroups(limit: 1, filter: { datetime_geq: "2026-11-25T21:00:00.000Z", datetime_lt: "2026-11-26T11:00:00.000Z", requestSource: "eyeball", edgeResponseContentTypeName: "html", edgeResponseStatus: 200, AND: [{ OR: [{ userAgent_like: "%facebookexternalhit/1.1 Facebot Twitterbot/1.0%" }, { userAgent_like: "WhatsApp/%" }] }] }) { count }'
    );
  });

  test('asks the missing pages of readers, and leaves out scans for files the site never had', () => {
    expect(query).toContain('{ edgeResponseStatus: 404 }');
    expect(query).toContain('{ clientRequestPath_notlike: "%.php%" }');
    expect(query).toContain('{ clientRequestPath_notlike: "%/.%" }');
  });

  test('asks every server error, from anyone', () => {
    expect(query).toContain(
      'failures: httpRequestsAdaptiveGroups(limit: 1, filter: { datetime_geq: "2026-11-25T21:00:00.000Z", datetime_lt: "2026-11-26T11:00:00.000Z", requestSource: "eyeball", edgeResponseStatus_geq: 500 }) { count }'
    );
  });
});

describe('decodeReaders', () => {
  test('reads each window once per address and agent, with its source, and leaves out server networks', async () => {
    expect(await Effect.runPromise(decodeReaders(await fixture('readers'), windows))).toEqual({
      hour: [{ ip: '192.0.2.1', agent: IPHONE_X, country: 'SA', source: Option.some('إكس') }],
      day: [
        { ip: '192.0.2.1', agent: IPHONE_X, country: 'SA', source: Option.some('إكس') },
        { ip: '192.0.2.1', agent: IPHONE_SAFARI, country: 'SA', source: Option.some('سناب شات') },
      ],
      hourBefore: [],
      dayBefore: [
        {
          ip: '2001:db8::1',
          agent:
            'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
          country: 'EG',
          source: Option.some('قافية'),
        },
      ],
    });
  });

  test('fails when a window is missing from the answer', async () => {
    const answer = zoneWith({
      ...emptyWindow('hour'),
      ...emptyWindow('day'),
      ...emptyWindow('hourBefore'),
    });
    expect(await failureOf(decodeReaders(answer, windows))).toContain('no dayBefore');
  });

  test('fails when the addresses on server networks are missing from the answer', async () => {
    const answer = zoneWith({ hour: [], day: [], hourBefore: [], dayBefore: [] });
    expect(await failureOf(decodeReaders(answer, windows))).toContain('no hourServers');
  });

  test('fails when a window has another shape', async () => {
    const answer = zoneWith({
      hour: [{ dimensions: { clientIP: 5 } }],
      hourServers: [],
    });
    expect(await failureOf(decodeReaders(answer, windows))).toContain('hour of an unknown shape');
  });

  test('fails with the message Cloudflare gives', async () => {
    expect(await failureOf(decodeReaders(await fixture('errors'), windows))).toContain(
      'unknown arg visits_gt'
    );
  });

  test('fails on an answer of another shape', async () => {
    expect(await failureOf(decodeReaders({ data: { viewer: { zones: [] } } }, windows))).toContain(
      'cloudflare'
    );
    expect(await failureOf(decodeReaders('<html>', windows))).toContain('unknown shape');
  });
});

describe('decodeSignals', () => {
  test('reads the pages, the shares, posters, and errors of the day', async () => {
    expect(await Effect.runPromise(decodeSignals(await fixture('signals')))).toEqual({
      pages: [
        { key: '/', count: 154 },
        { key: '/sunan-al-jumuah/', count: 7 },
      ],
      shares: 9,
      posters: 22,
      missing: [{ key: '/apple-touch-icon-precomposed.png', count: 24 }],
      failures: 0,
    });
  });

  test('fails when a part is missing from the answer', async () => {
    expect(await failureOf(decodeSignals(zoneWith({})))).toContain('no pages');
  });
});

describe('tapsQueryOf', () => {
  const days = {
    day0: span('2026-11-25T21:00:00Z', '2026-11-26T21:00:00Z'),
    day1: span('2026-11-26T21:00:00Z', '2026-11-27T21:00:00Z'),
  };
  const query = tapsQueryOf(days);

  test('asks each send of the taps each day, from the raw requests, which alone give the query on the free plan', () => {
    for (const alias of ['day0', 'day1']) {
      expect(query).toContain(` ${alias}: httpRequestsAdaptive(limit: 10000, filter: {`);
    }
    expect(query).toContain('{ clientIP clientRequestQuery }');
    expect(query).toContain(
      `{ clientRequestPath: "${TAPS_PATH}" }, { edgeResponseStatus_in: [200, 304] }`
    );
  });

  test('asks the sample of each day from the grouped requests, since the raw requests have no sampleInterval', () => {
    for (const alias of ['day0', 'day1']) {
      expect(query).toContain(` ${alias}Sampling: httpRequestsAdaptiveGroups(limit: 1, filter: {`);
    }
    expect(query.match(/\{ avg \{ sampleInterval \} \}/gu)).toHaveLength(2);
    for (const raw of query.matchAll(/httpRequestsAdaptive\(limit[^)]*\) \{ ([^}]*) \}/gu)) {
      expect(raw[1]).not.toContain('sampleInterval');
    }
  });

  test('counts only phones, where the button shows', () => {
    expect(query).toContain(
      '{ OR: [{ userAgent_like: "%iPhone%" }, { userAgent_like: "%Android%" }] }'
    );
  });

  test('counts only readers, not bots, and asks which of them are on server networks', () => {
    expect(query.match(/verifiedBotCategory: ""/gu)).toHaveLength(6);
    expect(query.match(/userAgent_like: "Mozilla\/5\.0 \(%"/gu)).toHaveLength(6);
    expect(query).toContain(' day0Servers: httpRequestsAdaptive(limit: 10000, filter: {');
    expect(query.match(/clientAsn_in: \[/gu)).toHaveLength(2);
  });

  test('asks three things a day, so ten days stay within the 50 Cloudflare takes at once', () => {
    const ten = Object.fromEntries(
      Array.from({ length: 10 }, (_, index) => [`day${String(index)}`, days.day0])
    );
    expect(tapsQueryOf(ten).match(/: httpRequestsAdaptive/gu)).toHaveLength(30);
  });
});

describe('decodeTaps', () => {
  const days = {
    day0: span('2026-11-25T21:00:00Z', '2026-11-26T21:00:00Z'),
    day1: span('2026-11-26T21:00:00Z', '2026-11-27T21:00:00Z'),
  };

  test("sums the taps of every day by section, each send weighed by its day's sample, and leaves out server networks and what no page sends", async () => {
    expect(await Effect.runPromise(decodeTaps(await fixture('taps'), days))).toEqual([
      { key: '/al-sabah-wa-al-masa/', count: (33 + 100) * 2 },
      { key: '/ind-al-nawm/', count: 100 * 2 + 7 },
    ]);
  });

  test('fails when a day, its servers, or its sample are missing from the answer', async () => {
    const whole = { day0: [], day0Servers: [], day0Sampling: [] };
    const day1 = { day1: [], day1Servers: [], day1Sampling: [] };
    expect(await failureOf(decodeTaps(zoneWith(whole), days))).toContain('no day1');
    expect(
      await failureOf(decodeTaps(zoneWith({ ...day1, day0: [], day0Sampling: [] }), days))
    ).toContain('no day0Servers');
    expect(
      await failureOf(decodeTaps(zoneWith({ ...day1, day0: [], day0Servers: [] }), days))
    ).toContain('no day0Sampling');
  });

  test('fails when a day has another shape', async () => {
    const answer = zoneWith({
      day0: [{ clientIP: '192.0.2.1' }],
      day0Servers: [],
      day0Sampling: [],
      day1: [],
      day1Servers: [],
      day1Sampling: [],
    });
    expect(await failureOf(decodeTaps(answer, days))).toContain('day0');
    const sampling = zoneWith({
      day0: [],
      day0Servers: [],
      day0Sampling: [{ avg: {} }],
      day1: [],
      day1Servers: [],
      day1Sampling: [],
    });
    expect(await failureOf(decodeTaps(sampling, days))).toContain('day0Sampling');
  });
});
