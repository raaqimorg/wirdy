import { Console, Data, Effect, FileSystem, Path, Schedule, Schema } from 'effect';
import { argumentsOf, run } from '../run.ts';
import { manifestOf, readBuilt } from '../../src/lib/offline.ts';
import { TAPS_PATH } from '../../src/lib/site.ts';
import {
  fingerprintProblems,
  namedIn,
  redirectsIn,
  settledProblems,
  type Redirect,
} from './collect.ts';

const AGENT = 'wirdy-url-check';
const READABLE = /\.(?:html|xml|txt|css|js|json|webmanifest)$/u;
const TIMEOUT = 30_000;
const ROUNDS = 12;
const PAUSE = '10 seconds';

class Unreachable extends Data.TaggedError('Unreachable')<{ readonly message: string }> {}

class FetchFailed extends Data.TaggedError('FetchFailed')<{ readonly message: string }> {}

type Answer = {
  readonly status: number;
  readonly location: string | null;
  readonly bytes: Uint8Array;
  readonly body: string;
};

const isPage = (path: string) => path.endsWith('/') || !/\.[a-z0-9]+$/u.test(path);

const ask = (base: string, path: string, method: 'GET' | 'HEAD') =>
  Effect.tryPromise({
    try: async (): Promise<Answer> => {
      const response = await fetch(new URL(path, base), {
        method,
        redirect: 'manual',
        headers: { 'user-agent': AGENT },
        signal: AbortSignal.timeout(TIMEOUT),
      });
      const bytes =
        method === 'GET' ? new Uint8Array(await response.arrayBuffer()) : new Uint8Array();
      const body = new TextDecoder().decode(bytes);
      return { status: response.status, location: response.headers.get('location'), bytes, body };
    },
    catch: (cause) => new FetchFailed({ message: `${path}: ${String(cause)}` }),
  }).pipe(Effect.retry({ times: 2, schedule: Schedule.spaced('2 seconds') }));

const namedInBuild = (dist: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const files = (yield* fs.readDirectory(dist, { recursive: true })).filter((file) =>
      READABLE.test(file)
    );
    const named = yield* Effect.forEach(files, (file) =>
      Effect.map(fs.readFileString(path.join(dist, file)), (text) => namedIn(file, text))
    );
    const rules = yield* fs.readFileString(path.join(dist, '_redirects'));
    return { named: named.flat(), redirects: redirectsIn(rules) };
  });

const problemsOfRedirect = (
  base: string,
  rule: Redirect,
  answer: Answer
): ReadonlyArray<string> => {
  if (answer.status !== rule.status)
    return [`${rule.from} answers ${String(answer.status)}, not ${String(rule.status)}`];
  const landed = answer.location === null ? '' : new URL(answer.location, base).pathname;
  return landed === rule.to ? [] : [`${rule.from} goes to ${landed}, not ${rule.to}`];
};

const program = Effect.gen(function* () {
  const [base] = yield* argumentsOf(Schema.Tuple([Schema.String]), 'bun run urls:check <base url>');
  const { named, redirects } = yield* namedInBuild('dist');
  const fingerprints = manifestOf(yield* readBuilt('dist')).pages;
  const anchors = new Map<string, Set<string>>();
  for (const url of named) {
    const [page = '', anchor] = url.split('#');
    if (!anchors.has(page)) anchors.set(page, new Set());
    if (anchor !== undefined && anchor !== '') anchors.get(page)?.add(anchor);
  }
  for (const rule of redirects) if (!anchors.has(rule.to)) anchors.set(rule.to, new Set());
  for (const page of Object.keys(fingerprints))
    if (!anchors.has(page)) anchors.set(page, new Set());
  if (!anchors.has(TAPS_PATH)) anchors.set(TAPS_PATH, new Set());
  const addresses = [...anchors.keys()].toSorted();

  const reached = addresses.map((address) =>
    Effect.map(
      ask(base, address, isPage(address) || Object.hasOwn(fingerprints, address) ? 'GET' : 'HEAD'),
      (answer): ReadonlyArray<string> => {
        if (answer.status !== 200) return [`${address} answers ${String(answer.status)}`];
        return [
          ...fingerprintProblems(fingerprints, address, answer.bytes),
          ...[...(anchors.get(address) ?? [])]
            .filter((anchor) => !answer.body.includes(`id="${decodeURIComponent(anchor)}"`))
            .map((anchor) => `${address}#${anchor} has no such place`),
        ];
      }
    )
  );
  const followed = redirects.map((rule) =>
    Effect.map(ask(base, rule.from, 'GET'), (answer) => problemsOfRedirect(base, rule, answer))
  );

  const problems = yield* settledProblems([...reached, ...followed], ROUNDS, PAUSE);
  const places = [...anchors.values()].reduce((total, set) => total + set.size, 0);
  yield* Console.log(
    `[urls] ${String(addresses.length)} addresses, ${String(places)} places, ${String(redirects.length)} redirects, ${String(Object.keys(fingerprints).length)} fingerprints on ${base}`
  );
  for (const problem of problems) yield* Console.error(`[urls] ${problem}`);
  if (problems.length > 0) {
    return yield* new Unreachable({
      message: `${String(problems.length)} addresses do not answer as they should`,
    });
  }
  yield* Console.log('[urls] every address answers');
});

run(program);
