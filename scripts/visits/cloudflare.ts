import { Array, Data, Effect, Option, Record, Redacted, Schedule, Schema } from 'effect';
import {
  QAFIYAH_PATH,
  daysOf,
  sumsOf,
  tapsOf,
  toCount,
  uniqueReadersOf,
  windowReadersOf,
} from './report.ts';
import type { Reader, Readers, Seen, Signals, Tally, Window } from './report.ts';
import { TAPS_PATH } from '../../src/lib/site.ts';

export class AnalyticsFailed extends Data.TaggedError('AnalyticsFailed')<{
  readonly message: string;
}> {}

export type Analytics = { readonly token: Redacted.Redacted; readonly zone: string };

const ENDPOINT = 'https://api.cloudflare.com/client/v4/graphql';

const PAGE_SIZE = 10_000;

const NOT_READER_AGENTS = [
  '%bot%',
  '%Bot%',
  '%crawl%',
  '%Crawl%',
  '%spider%',
  '%Spider%',
  '%Headless%',
  '%externalhit%',
  '%compatible;%',
  '%+http%',
];

const NOT_SITE_PATHS = ['%.php%', '%wp-%', '%/.%'];

const READER_AGENT = [
  '{ userAgent_like: "Mozilla/5.0 (%" }',
  ...NOT_READER_AGENTS.map((pattern) => `{ userAgent_notlike: "${pattern}" }`),
  '{ OR: [{ userAgent_notlike: "%iPhone%" }, { userAgent_like: "%AppleWebKit/605.1.15%" }] }',
  '{ OR: [{ userAgent_notlike: "%Chrome/__.%" }, { userAgent_like: "%Mobile%" }, { userAgent_like: "%Android%" }] }',
];

export const SERVER_NETWORKS: Readonly<Record<string, string>> = {
  '8075': 'Microsoft',
  '8987': 'Amazon',
  '9009': 'M247',
  '12876': 'Scaleway',
  '14061': 'DigitalOcean',
  '14618': 'Amazon',
  '16276': 'OVH',
  '16509': 'Amazon',
  '20473': 'Vultr',
  '24940': 'Hetzner',
  '31898': 'Oracle',
  '37963': 'Alibaba',
  '45090': 'Tencent',
  '45102': 'Alibaba',
  '49981': 'WorldStream',
  '51167': 'Contabo',
  '58683': 'Rackspace',
  '59253': 'Leaseweb',
  '60068': 'Datacamp',
  '60781': 'Leaseweb',
  '62240': 'Clouvider',
  '62610': 'Zenlayer',
  '63949': 'Linode',
  '132203': 'Tencent',
  '136907': 'Huawei',
  '212238': 'Datacamp',
  '215125': 'Church of Cyberology',
  '396982': 'Google Cloud',
};

const READ = '{ edgeResponseStatus: 200 }';

const OPENED =
  '{ OR: [{ edgeResponseContentTypeName: "html", edgeResponseStatus: 200 }, { clientRequestPath: "/service-worker.js", edgeResponseStatus_in: [200, 304] }] }';

const SITE_FILE =
  '{ OR: [{ clientRequestPath_like: "/_astro/%" }, { clientRequestPath: "/service-worker.js" }] }, { edgeResponseStatus_in: [200, 304] }';

const PREVIEW_AGENTS = ['%facebookexternalhit/1.1 Facebot Twitterbot/1.0%', 'WhatsApp/%'];

const LINK_SOURCES = ['%ref=%', '%utm_source=%', '%fbclid=%'];

const anyOf = (field: string, patterns: ReadonlyArray<string>) =>
  `{ OR: [${patterns.map((pattern) => `{ ${field}: "${pattern}" }`).join(', ')}] }`;

const windowFilterOf = (window: Window) =>
  `datetime_geq: "${window.from.toISOString()}", datetime_lt: "${window.to.toISOString()}", requestSource: "eyeball"`;

const readerFilterOf = (
  window: Window,
  more: ReadonlyArray<string>,
  also: ReadonlyArray<string> = []
) =>
  `{ ${[windowFilterOf(window), 'verifiedBotCategory: ""', ...also].join(', ')}, AND: [${[...READER_AGENT, ...more].join(', ')}] }`;

const groups = (alias: string, options: string, selection: string) =>
  `${alias}: httpRequestsAdaptiveGroups(${options}) { ${selection} }`;

const events = (alias: string, filter: string, selection: string) =>
  `${alias}: httpRequestsAdaptive(limit: ${String(PAGE_SIZE)}, filter: ${filter}) { ${selection} }`;

const VISITS = 'sum { visits }';

const queryOf = (parts: ReadonlyArray<string>) =>
  `query ($zone: string!) { viewer { zones(filter: { zoneTag: $zone }) { ${parts.join(' ')} } } }`;

const ON_SERVERS = `clientAsn_in: [${Object.keys(SERVER_NETWORKS)
  .map((asn) => `"${asn}"`)
  .join(', ')}]`;

const TAPPED = `{ clientRequestPath: "${TAPS_PATH}" }, { edgeResponseStatus_in: [200, 304] }, { OR: [{ userAgent_like: "%iPhone%" }, { userAgent_like: "%Android%" }] }`;

export function readersQueryOf<K extends string>(windows: Readonly<Record<K, Window>>): string {
  return queryOf(
    Record.collect(windows, (key, window) => [
      groups(
        key,
        `limit: ${String(PAGE_SIZE)}, filter: ${readerFilterOf(window, [OPENED])}`,
        'count dimensions { clientIP userAgent clientCountryName }'
      ),
      events(`${key}Servers`, readerFilterOf(window, [OPENED], [ON_SERVERS]), 'clientIP'),
      events(
        `${key}Tagged`,
        readerFilterOf(
          window,
          [READ, anyOf('clientRequestQuery_like', LINK_SOURCES)],
          ['edgeResponseContentTypeName: "html"']
        ),
        'clientIP userAgent clientRequestQuery'
      ),
      groups(
        `${key}FromQafiyah`,
        `limit: ${String(PAGE_SIZE)}, filter: ${readerFilterOf(window, ['{ edgeResponseStatus: 302 }', `{ clientRequestPath: "${QAFIYAH_PATH}" }`])}`,
        'count dimensions { clientIP userAgent }'
      ),
      groups(
        `${key}Traced`,
        `limit: ${String(PAGE_SIZE)}, filter: ${readerFilterOf(window, [SITE_FILE])}`,
        'count dimensions { clientIP userAgent }'
      ),
    ]).flat()
  );
}

export function tapsQueryOf<K extends string>(windows: Readonly<Record<K, Window>>): string {
  return queryOf(
    Record.collect(windows, (key, window) => [
      events(key, readerFilterOf(window, [TAPPED]), 'clientIP clientRequestQuery'),
      events(`${key}Servers`, readerFilterOf(window, [TAPPED], [ON_SERVERS]), 'clientIP'),
      groups(
        `${key}Sampling`,
        `limit: 1, filter: ${readerFilterOf(window, [TAPPED])}`,
        'avg { sampleInterval }'
      ),
    ]).flat()
  );
}

export function signalsQueryOf(window: Window): string {
  const sitePaths = NOT_SITE_PATHS.map((pattern) => `{ clientRequestPath_notlike: "${pattern}" }`);
  return queryOf([
    groups(
      'pages',
      `limit: 200, orderBy: [sum_visits_DESC], filter: ${readerFilterOf(window, [READ])}`,
      `${VISITS} dimensions { clientRequestPath }`
    ),
    groups(
      'shares',
      `limit: 1, filter: { ${windowFilterOf(window)}, edgeResponseContentTypeName: "html", edgeResponseStatus: 200, AND: [${anyOf('userAgent_like', PREVIEW_AGENTS)}] }`,
      'count'
    ),
    groups(
      'posters',
      `limit: 1, filter: ${readerFilterOf(window, [READ, '{ clientRequestPath_like: "/posters/%" }'])}`,
      'count'
    ),
    groups(
      'missing',
      `limit: 5, orderBy: [count_DESC], filter: ${readerFilterOf(window, ['{ edgeResponseStatus: 404 }', ...sitePaths])}`,
      'count dimensions { clientRequestPath }'
    ),
    groups(
      'failures',
      `limit: 1, filter: { ${windowFilterOf(window)}, edgeResponseStatus_geq: 500 }`,
      'count'
    ),
  ]);
}

const answerSchema = Schema.Struct({
  data: Schema.NullOr(
    Schema.Struct({
      viewer: Schema.Struct({
        zones: Schema.Array(Schema.Record(Schema.String, Schema.Array(Schema.Unknown))),
      }),
    })
  ),
  errors: Schema.optionalKey(
    Schema.NullOr(Schema.Array(Schema.Struct({ message: Schema.String })))
  ),
});

const countSchema = Schema.Struct({ count: Schema.Number });
const readerSchema = Schema.Struct({
  dimensions: Schema.Struct({
    clientIP: Schema.String,
    userAgent: Schema.String,
    clientCountryName: Schema.String,
  }),
});
const serverSchema = Schema.Struct({ clientIP: Schema.String });
const clientSchema = Schema.Struct({
  dimensions: Schema.Struct({ clientIP: Schema.String, userAgent: Schema.String }),
});
const taggedSchema = Schema.Struct({
  clientIP: Schema.String,
  userAgent: Schema.String,
  clientRequestQuery: Schema.String,
});
const pathsSchema = Schema.Struct({
  sum: Schema.Struct({ visits: Schema.Number }),
  dimensions: Schema.Struct({ clientRequestPath: Schema.String }),
});
const missingSchema = Schema.Struct({
  count: Schema.Number,
  dimensions: Schema.Struct({ clientRequestPath: Schema.String }),
});

const sentSchema = Schema.Struct({
  clientIP: Schema.String,
  clientRequestQuery: Schema.String,
});
const samplingSchema = Schema.Struct({
  avg: Schema.Struct({ sampleInterval: Schema.Number }),
});

type Zone = Readonly<Record<string, ReadonlyArray<unknown>>>;

const failed = (message: string) => new AnalyticsFailed({ message: `cloudflare: ${message}` });

const zoneOf = (json: unknown) =>
  Effect.gen(function* () {
    const answer = yield* Effect.mapError(Schema.decodeUnknownEffect(answerSchema)(json), () =>
      failed('an answer of an unknown shape')
    );
    const errors = answer.errors ?? [];
    if (errors.length > 0) {
      return yield* failed(errors.map((error) => error.message).join('; '));
    }
    return yield* Option.match(Array.head(answer.data?.viewer.zones ?? []), {
      onNone: () => Effect.fail(failed('no zone in the answer')),
      onSome: Effect.succeed,
    });
  });

const rowsOf = <A>(zone: Zone, key: string, schema: Schema.Codec<A>) =>
  Effect.gen(function* () {
    const rows = yield* Option.match(Option.fromUndefinedOr(zone[key]), {
      onNone: () => Effect.fail(failed(`no ${key} in the answer`)),
      onSome: Effect.succeed,
    });
    return yield* Effect.mapError(Schema.decodeUnknownEffect(Schema.Array(schema))(rows), () =>
      failed(`${key} of an unknown shape`)
    );
  });

const countIn = (zone: Zone, key: string) =>
  Effect.map(rowsOf(zone, key, countSchema), (rows) =>
    Option.match(Array.head(rows), { onNone: () => 0, onSome: (row) => toCount(row.count) })
  );

const windowReadersIn = (zone: Zone, key: string) =>
  Effect.gen(function* () {
    const seen = yield* rowsOf(zone, key, readerSchema);
    const servers = yield* rowsOf(zone, `${key}Servers`, serverSchema);
    const tagged = yield* rowsOf(zone, `${key}Tagged`, taggedSchema);
    const fromQafiyah = yield* rowsOf(zone, `${key}FromQafiyah`, clientSchema);
    const traced = yield* rowsOf(zone, `${key}Traced`, clientSchema);
    return windowReadersOf({
      seen: seen.map((row): Seen => ({
        ip: row.dimensions.clientIP,
        agent: row.dimensions.userAgent,
        country: row.dimensions.clientCountryName,
      })),
      servers: servers.map((row) => row.clientIP),
      tagged: tagged.map((row) => ({
        ip: row.clientIP,
        agent: row.userAgent,
        query: row.clientRequestQuery,
      })),
      fromQafiyah: fromQafiyah.map((row) => ({
        ip: row.dimensions.clientIP,
        agent: row.dimensions.userAgent,
      })),
      traced: traced.map((row) => ({
        ip: row.dimensions.clientIP,
        agent: row.dimensions.userAgent,
      })),
    });
  });

export const decodeReaders = <K extends string>(
  json: unknown,
  windows: Readonly<Record<K, Window>>
) =>
  Effect.gen(function* () {
    const zone = yield* zoneOf(json);
    const decoded = new Map<string, ReadonlyArray<Reader>>();
    yield* Effect.forEach(Record.keys(windows), (key) =>
      Effect.map(windowReadersIn(zone, key), (readers) => {
        decoded.set(key, readers);
      })
    );
    const readers: Readers<K> = Record.map(windows, (_window, key) => decoded.get(key) ?? []);
    return readers;
  });

export const decodeTaps = <K extends string>(json: unknown, windows: Readonly<Record<K, Window>>) =>
  Effect.gen(function* () {
    const zone = yield* zoneOf(json);
    const days = yield* Effect.forEach(Record.keys(windows), (key) =>
      Effect.gen(function* () {
        const sent = yield* rowsOf(zone, key, sentSchema);
        const servers = new Set(
          (yield* rowsOf(zone, `${key}Servers`, serverSchema)).map((row) => row.clientIP)
        );
        const sampling = yield* rowsOf(zone, `${key}Sampling`, samplingSchema);
        const interval = sampling[0]?.avg.sampleInterval ?? 1;
        return Array.getSomes(
          sent
            .filter((row) => !servers.has(row.clientIP))
            .map((row) =>
              Option.map(tapsOf(row.clientRequestQuery), (tally): Tally => ({
                key: tally.key,
                count: tally.count * interval,
              }))
            )
        );
      })
    );
    return sumsOf(days.flat());
  });

export const decodeSignals = (json: unknown) =>
  Effect.gen(function* () {
    const zone = yield* zoneOf(json);
    const pages = yield* rowsOf(zone, 'pages', pathsSchema);
    const missing = yield* rowsOf(zone, 'missing', missingSchema);
    const signals: Signals = {
      pages: pages.map((row): Tally => ({
        key: row.dimensions.clientRequestPath,
        count: toCount(row.sum.visits),
      })),
      shares: yield* countIn(zone, 'shares'),
      posters: yield* countIn(zone, 'posters'),
      missing: missing.map((row): Tally => ({
        key: row.dimensions.clientRequestPath,
        count: toCount(row.count),
      })),
      failures: yield* countIn(zone, 'failures'),
    };
    return signals;
  });

const post = (analytics: Analytics, query: string) =>
  Effect.gen(function* () {
    const reason = (cause: unknown) =>
      failed(cause instanceof Error ? cause.message : String(cause));
    const response = yield* Effect.tryPromise({
      try: () =>
        fetch(ENDPOINT, {
          method: 'POST',
          headers: {
            authorization: `Bearer ${Redacted.value(analytics.token)}`,
            'content-type': 'application/json',
          },
          body: JSON.stringify({ query, variables: { zone: analytics.zone } }),
          signal: AbortSignal.timeout(30_000),
        }),
      catch: reason,
    });
    if (!response.ok) return yield* failed(`answered ${String(response.status)}`);
    return yield* Effect.tryPromise({
      try: (): Promise<unknown> => response.json(),
      catch: reason,
    });
  }).pipe(Effect.retry({ times: 2, schedule: Schedule.spaced('2 seconds') }));

export const readersOf = <K extends string>(
  analytics: Analytics,
  windows: Readonly<Record<K, Window>>
) =>
  Effect.flatMap(post(analytics, readersQueryOf(windows)), (json) => decodeReaders(json, windows));

const DAYS_A_QUERY = 10;

export const readersByDayOf = (analytics: Analytics, window: Window) =>
  Effect.map(
    Effect.forEach(Array.chunksOf(daysOf(window), DAYS_A_QUERY), (days) =>
      readersOf(
        analytics,
        Object.fromEntries(days.map((day, index) => [`day${String(index)}`, day]))
      )
    ),
    (parts) => uniqueReadersOf(parts.flatMap((readers) => Object.values(readers).flat()))
  );

export const signalsOf = (analytics: Analytics, window: Window) =>
  Effect.flatMap(post(analytics, signalsQueryOf(window)), decodeSignals);

export const tapsByDayOf = (analytics: Analytics, window: Window) =>
  Effect.map(
    Effect.forEach(Array.chunksOf(daysOf(window), DAYS_A_QUERY), (days) => {
      const windows = Object.fromEntries(days.map((day, index) => [`day${String(index)}`, day]));
      return Effect.flatMap(post(analytics, tapsQueryOf(windows)), (json) =>
        decodeTaps(json, windows)
      );
    }),
    (parts) => sumsOf(parts.flat())
  );
