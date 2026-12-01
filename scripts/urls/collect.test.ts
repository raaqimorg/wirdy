import { describe, expect, test } from 'bun:test';
import { Effect } from 'effect';
import { hashOf } from '../../src/lib/offline.ts';
import { fingerprintProblems, namedIn, redirectsIn, settledProblems } from './collect.ts';

describe('namedIn', () => {
  test('names each link, source, and image of a page, on this site only', () => {
    const page = [
      '<a href="/nawm/">',
      '<img src="/og/nawm/a-1234abcd.png" srcset="/a.png 1x, /b.png 2x">',
      '<meta property="og:image" content="https://wirdy.site/og/home.png">',
      '<a href="https://dorar.net/hadith/1">',
      '<a href="mailto:contact@example.test">',
      '<link rel="preconnect" href="//example.test">',
    ].join('');
    expect(namedIn('index.html', page)).toEqual([
      '/nawm/',
      '/og/nawm/a-1234abcd.png',
      '/a.png',
      '/b.png',
      '/og/home.png',
    ]);
  });

  test('keeps the place a link points to, and reads a bare one as a place on its own page', () => {
    expect(namedIn('nawm/index.html', '<a href="/salah/#al-kursi"><a href="#al-hifz">')).toEqual([
      '/salah/#al-kursi',
      '/nawm/#al-hifz',
    ]);
  });

  test('reads a bare place only from a link, and no color as one', () => {
    expect(namedIn('nawm/index.html', '<meta name="theme-color" content="#060f13">')).toEqual([]);
  });

  test('reads the links inside the data of a page', () => {
    const posters =
      '{&quot;s&quot;:[&quot;/posters/nawm/story-light-1234abcd.png&quot;,&quot;wirdy-nawm.png&quot;]}';
    expect(namedIn('nawm/index.html', `<div data-posters="${posters}">`)).toEqual([
      '/posters/nawm/story-light-1234abcd.png',
    ]);
  });

  test('reads the addresses of the structured data, and not the names of its nodes', () => {
    const graph = JSON.stringify({
      '@graph': [
        {
          '@id': 'https://wirdy.site/#website',
          url: 'https://wirdy.site/',
          logo: 'https://wirdy.site/icon.png',
        },
      ],
    });
    expect(namedIn('index.html', `<script type="application/ld+json">${graph}</script>`)).toEqual([
      '/',
      '/icon.png',
    ]);
  });

  test('reads the sitemap, the files for machines, and the stylesheets', () => {
    expect(namedIn('sitemap.xml', '<loc>https://wirdy.site/nawm/</loc>')).toEqual(['/nawm/']);
    expect(namedIn('llms.txt', '- [النوم](https://wirdy.site/nawm/): adhkar')).toEqual(['/nawm/']);
    expect(
      namedIn('site.webmanifest', '{"start_url":"/","icons":[{"src":"/icon-192.png"}]}')
    ).toEqual(['/', '/icon-192.png']);
    expect(
      namedIn('_astro/a.css', '@font-face{src:url(/fonts/naskh.woff2) format("woff2")}')
    ).toEqual(['/fonts/naskh.woff2']);
  });

  test('reads the pages the service worker keeps', () => {
    expect(
      namedIn('service-worker.js', 'const PAGES = {"/nawm/":"ab12","/search/index.json":"cd34"};')
    ).toEqual(['/nawm/', '/search/index.json']);
  });
});

describe('redirectsIn', () => {
  test('reads each plain rule, and leaves a rule with a splat or a placeholder to its pattern', () => {
    const rules = [
      '/nawm/ /ind-al-nawm/ 301',
      '/qafiyah / 302',
      '/apple-touch-icon-* /apple-touch-icon.png 200',
      '/old/:slug /new/:slug 301',
      '',
      '# a note',
    ].join('\n');
    expect(redirectsIn(rules)).toEqual([
      { from: '/nawm/', to: '/ind-al-nawm/', status: 301 },
      { from: '/qafiyah', to: '/', status: 302 },
    ]);
  });
});

describe('fingerprintProblems', () => {
  const built = new TextEncoder().encode('<html><head></head>nawm</html>');
  const fingerprints = { '/nawm/': hashOf(built) };

  test('passes a page whose bytes are the bytes of the build', () => {
    expect(fingerprintProblems(fingerprints, '/nawm/', built)).toEqual([]);
  });

  test('names a page the server rewrote, which the service worker would never keep', () => {
    const rewritten = new TextEncoder().encode(
      '<html><head><meta name="agent:x" content="y"></head>nawm</html>'
    );
    expect(fingerprintProblems(fingerprints, '/nawm/', rewritten)).toEqual([
      '/nawm/ differs from the build, so the service worker keeps no copy of it',
    ]);
  });

  test('ignores a file the service worker has no fingerprint for', () => {
    expect(fingerprintProblems(fingerprints, '/og/home.png', built)).toEqual([]);
  });
});

const settling = (answers: ReadonlyArray<ReadonlyArray<string>>) => {
  let asked = 0;
  const check = Effect.sync(() => {
    asked += 1;
    return answers[Math.min(asked, answers.length) - 1] ?? [];
  });
  return { check, asked: () => asked };
};

describe('settledProblems', () => {
  test('asks again only the checks that failed, until they pass', async () => {
    const late = settling([['/nawm/ differs'], ['/nawm/ differs'], []]);
    const ready = settling([[]]);
    const problems = await Effect.runPromise(settledProblems([late.check, ready.check], 5, 0));
    expect(problems).toEqual([]);
    expect(late.asked()).toBe(3);
    expect(ready.asked()).toBe(1);
  });

  test('gives the last problems of a check that never passes, after the last round', async () => {
    const broken = settling([['/nawm/ answers 404']]);
    const problems = await Effect.runPromise(settledProblems([broken.check], 3, 0));
    expect(problems).toEqual(['/nawm/ answers 404']);
    expect(broken.asked()).toBe(3);
  });
});
