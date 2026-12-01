import { Console, Duration, Effect } from 'effect';
import { hashOf } from '../../src/lib/offline.ts';
import { SITE } from '../../src/lib/site.ts';

export type Redirect = { readonly from: string; readonly to: string; readonly status: number };

const ENTITIES: Readonly<Record<string, string>> = {
  '&quot;': '"',
  '&#34;': '"',
  '&#39;': "'",
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&',
};

const unescaped = (text: string) =>
  text.replaceAll(/&(?:quot|#34|#39|lt|gt|amp);/gu, (entity) => ENTITIES[entity] ?? entity);

const pageOf = (file: string) => `/${file.replace(/index\.html$/u, '').replace(/\.html$/u, '')}`;

const pathOf = (value: string, file: string): string | undefined => {
  const url = value.trim();
  if (url.startsWith('#')) return url.length > 1 ? `${pageOf(file)}${url}` : undefined;
  const local = url.startsWith(SITE.url) ? url.slice(SITE.url.length) || '/' : url;
  if (!local.startsWith('/') || local.startsWith('//')) return undefined;
  return local;
};

const addressesIn = (value: unknown, key = ''): ReadonlyArray<string> => {
  if (typeof value === 'string') return key === '@id' ? [] : [value];
  if (Array.isArray(value)) return value.flatMap((item) => addressesIn(item));
  if (value !== null && typeof value === 'object')
    return Object.entries(value).flatMap(([name, item]) => addressesIn(item, name));
  return [];
};

const quoted = (text: string) =>
  [...text.matchAll(/"(\/[^"\s]*|https:\/\/wirdy\.site[^"\s]*)"/gu)].map(([, url]) => url ?? '');

const fromPage = (text: string): ReadonlyArray<string> => {
  const graphs = [
    ...text.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gu),
  ].flatMap(([, json]) => addressesIn(JSON.parse(json ?? 'null')));
  const markup = text.replaceAll(/<script[\s\S]*?<\/script>/gu, '');
  const attributes = [...markup.matchAll(/\s([\w:-]+)="([^"]*)"/gu)].flatMap(([, name, raw]) => {
    const value = unescaped(raw ?? '');
    if (name === 'srcset')
      return value.split(',').map((part) => part.trim().split(/\s+/u)[0] ?? '');
    if (value.startsWith('{') || value.startsWith('[')) return quoted(value);
    if (name === 'href') return [value];
    if (['src', 'content', 'poster', 'action'].includes(name ?? '') && !value.startsWith('#'))
      return [value];
    return [];
  });
  return [...attributes, ...graphs];
};

const candidatesIn = (file: string, text: string): ReadonlyArray<string> => {
  if (file.endsWith('.html')) return fromPage(text);
  if (file.endsWith('.xml'))
    return [...text.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(([, url]) => url ?? '');
  if (file.endsWith('.txt')) return text.match(/https:\/\/wirdy\.site[^\s)]*/gu) ?? [];
  if (file.endsWith('.css'))
    return [...text.matchAll(/url\(["']?(\/[^)"']+)/gu)].map(([, url]) => url ?? '');
  if (file.endsWith('.json') || file.endsWith('.webmanifest') || file.endsWith('.js'))
    return quoted(text);
  return [];
};

export const namedIn = (file: string, text: string): ReadonlyArray<string> =>
  candidatesIn(file, text).flatMap((value) => {
    const path = pathOf(value, file);
    return path === undefined || path.includes('*') ? [] : [path];
  });

export const redirectsIn = (rules: string): ReadonlyArray<Redirect> =>
  rules.split('\n').flatMap((line) => {
    const [from, to, status] = line.trim().split(/\s+/u);
    if (from === undefined || to === undefined || from.startsWith('#') || /[*:]/u.test(from))
      return [];
    return [{ from, to, status: Number(status ?? '301') }];
  });

export const fingerprintProblems = (
  fingerprints: Readonly<Record<string, string>>,
  path: string,
  bytes: Uint8Array
): ReadonlyArray<string> =>
  Object.hasOwn(fingerprints, path) && fingerprints[path] !== hashOf(bytes)
    ? [`${path} differs from the build, so the service worker keeps no copy of it`]
    : [];

const failingOf = <E, R>(checks: ReadonlyArray<Effect.Effect<ReadonlyArray<string>, E, R>>) =>
  Effect.map(
    Effect.forEach(checks, (check) => Effect.map(check, (problems) => ({ check, problems })), {
      concurrency: 8,
    }),
    (results) => results.filter(({ problems }) => problems.length > 0)
  );

export const settledProblems = <E, R>(
  checks: ReadonlyArray<Effect.Effect<ReadonlyArray<string>, E, R>>,
  rounds: number,
  pause: Duration.Input
) =>
  Effect.gen(function* () {
    let failing = yield* failingOf(checks);
    for (let round = 1; round < rounds && failing.length > 0; round += 1) {
      yield* Console.log(
        `[urls] ${String(failing.length)} addresses do not answer yet, asking again in ${Duration.format(Duration.fromInputUnsafe(pause))}`
      );
      yield* Effect.sleep(pause);
      failing = yield* failingOf(failing.map(({ check }) => check));
    }
    return failing.flatMap(({ problems }) => problems);
  });
