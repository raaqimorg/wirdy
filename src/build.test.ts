import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { Window } from 'happy-dom';
import { Option } from 'effect';
import { BORROWED, OCCASIONS, OCCASION_IDS, type Occasion } from './lib/occasions';
import { adhkarLabel } from './lib/arabic';
import { homeCardFile } from './lib/card';
import { ICON_VERSION, markSvg } from './lib/mark';
import { PALETTE } from './lib/palette';
import { GUIDE_IDS, GUIDES, isGuide, RAAQIM, SECTION_IDS, SITE, TAPS_PATH } from './lib/site';
import { tapsOf } from '../scripts/visits/report';

let html = '';
let notFound = '';
let pages: Record<string, string> = {};
let all = '';
let css = '';

const DIST = join(process.cwd(), 'dist');
const ADHKAR = join(process.cwd(), 'content/adhkar');
const contentFiles = readdirSync(ADHKAR, { recursive: true, encoding: 'utf8' }).filter((f) =>
  f.endsWith('.md')
);
const dorarLinksIn = (f: string) =>
  readFileSync(join(ADHKAR, f), 'utf8').match(/^ +url: "https:\/\/dorar\.net\//gmu)?.length ?? 0;
const borrowedOn = (id: Occasion) => {
  const { first, last } = BORROWED[id] ?? { first: [], last: [] };
  return [...first, ...last].map(({ from, slug }) =>
    contentFiles.find(
      (f) => f.startsWith(`${from}/`) && f.replace(/\.md$/u, '').replace(/^.*\/\d+-/u, '') === slug
    )!
  );
};
const borrowed = OCCASION_IDS.flatMap((id) => borrowedOn(id));
const expected = contentFiles.length;
const takhrijLinks = [...contentFiles, ...borrowed]
  .map((f) => dorarLinksIn(f))
  .reduce((sum, count) => sum + count, 0);
const headlines = new Set(
  contentFiles.map((f) => readFileSync(join(ADHKAR, f), 'utf8').match(/^headline: (.+)$/mu)![1])
);
const guidePages = GUIDE_IDS.map((guide) => GUIDES[guide].path.slice(1, -1));
const sectionPages = OCCASIONS.map(({ path }) => path.slice(1, -1));
const hadithsOf = (guide: (typeof GUIDE_IDS)[number]) =>
  readdirSync(join(process.cwd(), 'content', guide))
    .filter((f) => f.endsWith('.md'))
    .toSorted()
    .map((f) => f.replace(/\.md$/u, '').replace(/^\d+-/u, ''));
const hadiths = GUIDE_IDS.flatMap((guide) =>
  hadithsOf(guide).map((slug) => `${GUIDES[guide].path.slice(1)}${slug}`)
);

const countOf = (id: string) => contentFiles.filter((f) => f.startsWith(`${id}/`)).length;
const shownOn = (id: Occasion) => countOf(id) + borrowedOn(id).length;
const pageOf = (file: string) => {
  const [occasion = '', name = ''] = file
    .replace(/\.md$/u, '')
    .replace(/\/\d+-/u, '/')
    .split('/');
  const section = OCCASIONS.find(({ id }) => id === occasion);
  return { occasion, name, path: `${section?.path.slice(1) ?? `${occasion}/`}${name}` };
};
const graphOf = (page: string) =>
  JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/u)![1]!)[
    '@graph'
  ] as { '@type': string; [key: string]: unknown }[];
const expectPartOf = (page: string, section: string) => {
  const graph = graphOf(page);
  const canonical = page.match(/<link rel="canonical" href="([^"]+)"/u)![1];
  expect(graph.some((node) => node['@type'] === 'BreadcrumbList')).toBe(false);
  expect(graph.find((node) => node['@id'] === canonical)!['isPartOf']).toEqual({ '@id': section });
  expect(graph.find((node) => node['@id'] === section)).toMatchObject({
    '@type': 'CollectionPage',
    url: section,
  });
};
const metaOf = (page: string, attr: string, name: string) =>
  page.match(
    new RegExp(`<meta ${attr}="${name.replaceAll(/[+]/gu, '\\$&')}" content="([^"]*)"`, 'u')
  )?.[1];
const openedAt = async (path: string, query: string) => {
  const page = new Window({
    url: `${SITE.url}/${path}/${query}`,
    settings: {
      enableJavaScriptEvaluation: true,
      suppressInsecureJavaScriptEnvironmentWarning: true,
      disableJavaScriptFileLoading: true,
      handleDisabledFileLoadingAsSuccess: true,
    },
  });
  page.document.write(readFileSync(join(DIST, path, 'index.html'), 'utf8'));
  await page.happyDOM.waitUntilComplete();
  return page;
};
const leftAfter = async (path: string, taps: number) => {
  const page = await openedAt(path, '');
  const urls: string[] = [];
  page.fetch = (url: unknown) => {
    urls.push(String(url));
    return Promise.resolve(new page.Response(''));
  };
  const button = page.document.querySelector('[data-count-add]');
  if (taps > 0) {
    if (!(button instanceof page.HTMLElement)) throw new TypeError(`no button on ${path}`);
    for (let tap = 0; tap < taps; tap += 1) button.click();
  }
  page.dispatchEvent(new page.Event('pagehide'));
  page.dispatchEvent(Object.assign(new page.Event('pageshow'), { persisted: true }));
  page.dispatchEvent(new page.Event('pagehide'));
  await page.happyDOM.close();
  return { urls, hasButton: button !== null };
};

const sentFrom = (n: number) => `${TAPS_PATH}?n=${String(n)}&p=%2Fal-sabah-wa-al-masa%2F`;

const pngSize = (file: string) => {
  const png = readFileSync(join(DIST, file));
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

const cornerOf = (file: string) => {
  const png = readFileSync(file);
  const chunks: Buffer[] = [];
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12) {
    if (png.toString('latin1', at + 4, at + 8) !== 'IDAT') continue;
    chunks.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  return [...inflateSync(Buffer.concat(chunks)).subarray(1, 4)];
};
const unescaped = (text: string) =>
  text
    .replaceAll(/&#34;|&quot;/gu, '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');
const plain = (text: string) => text.replaceAll(/\s+/gu, ' ').trim();
const stopped = (text: string) => /[.]\s*$/u.test(text) && !/^https?:\/\//u.test(text);
const stringsOf = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap((item: unknown) => stringsOf(item));
  if (value !== null && typeof value === 'object')
    return Object.values(value).flatMap((item: unknown) => stringsOf(item));
  return [];
};

const own = (path: string) => readFileSync(join(DIST, path, 'index.html'), 'utf8');
const facesOf = (page: string) =>
  [
    ...page.matchAll(
      /<link rel="preload" href="\/_astro\/([a-z0-9-]+?)(?:-normal)?\.[A-Za-z0-9_-]{8}\.(?:woff2|ttf)"/gu
    ),
  ].map(([, name]) => name!);

const barOf = (page: string) => page.match(/<nav class="bar[ "][\s\S]*?<\/nav>/u)![0];
const onlyAt = (mode: string) =>
  contentFiles.filter(
    (f) =>
      f.startsWith('al-sabah-wa-al-masa/') &&
      readFileSync(join(ADHKAR, f), 'utf8').includes(`mode: "${mode}"`)
  ).length;

const fills = (text: string) =>
  [...text.matchAll(/fill="(#[0-9a-f]{6})"/gu)].map(([, fill]) => fill);

const cardTo = (path: string) => new RegExp(`<a class="occasion-card [^"]*" href="${path}"`, 'u');

const petals = (text: string) =>
  (text.match(/<circle cx="[\d.]+" cy="[\d.]+" r="6\.4"/gu) ?? []).map((c) =>
    c.replaceAll(/\s+/gu, ' ')
  );

beforeAll(() => {
  const vitest = new Set(['DEV', 'PROD', 'MODE', 'SSR', 'BASE_URL']);
  const shell = Object.entries(process.env).filter(([key]) => !vitest.has(key));
  execSync('bun run build', {
    stdio: 'inherit',
    env: { ...Object.fromEntries(shell), NODE_ENV: 'production' },
  });
  html = readFileSync(join(DIST, 'index.html'), 'utf8');
  pages = Object.fromEntries(
    OCCASIONS.map(({ id, path }) => [id, readFileSync(join(DIST, path, 'index.html'), 'utf8')])
  );
  all = [html, ...Object.values(pages)].join('\n');
  notFound = existsSync(join(DIST, '404.html')) ? readFileSync(join(DIST, '404.html'), 'utf8') : '';
  css = readdirSync(join(DIST, '_astro'))
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(join(DIST, '_astro', f), 'utf8'))
    .join('\n');
});

describe('built site', () => {
  it('gives every page one stylesheet and no style of its own, so the cascade keeps its order', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    const sheets = readdirSync(join(DIST, '_astro')).filter((file) => file.endsWith('.css'));
    expect(sheets).toHaveLength(1);
    const link = `<link rel="stylesheet" href="/_astro/${sheets[0]!}">`;
    const others = files.filter((file) => {
      const page = readFileSync(join(DIST, file), 'utf8').replaceAll(
        /<noscript>[\s\S]*?<\/noscript>/gu,
        ''
      );
      const links = page.match(/<link rel="stylesheet"[^>]*>/gu) ?? [];
      return links.length !== 1 || links[0] !== link || page.includes('<style');
    });
    expect(others).toEqual([]);
  });

  it('points every aria reference at an id on the same page', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    const missing = files.flatMap((file) => {
      const page = readFileSync(join(DIST, file), 'utf8');
      const ids = new Set([...page.matchAll(/\sid="([^"]+)"/gu)].map(([, id]) => id));
      return [...page.matchAll(/\saria-(?:labelledby|describedby|controls)="([^"]+)"/gu)]
        .flatMap(([, refs]) => (refs ?? '').split(/\s+/u))
        .filter((ref) => !ids.has(ref))
        .map((ref) => `${file}: ${ref}`);
    });
    expect(missing).toEqual([]);
  });

  it('gives no two elements of a page the same id', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    const repeated = files.flatMap((file) => {
      const ids = [...readFileSync(join(DIST, file), 'utf8').matchAll(/\sid="([^"]+)"/gu)].map(
        ([, id]) => id
      );
      return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].map(
        (id) => `${file}: ${id}`
      );
    });
    expect(repeated).toEqual([]);
  });

  it('writes no object or prop of a component as an attribute of any page', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    const leaks = files.flatMap((file) =>
      [...readFileSync(join(DIST, file), 'utf8').matchAll(/\s[a-z-]+="\[object Object\]"/gu)].map(
        ([attribute]) => `${file}:${attribute}`
      )
    );
    expect(leaks).toEqual([]);
  });

  it('is right-to-left Arabic on every page', () => {
    for (const page of [html, ...Object.values(pages)]) {
      expect(page).toContain('lang="ar"');
      expect(page).toContain('dir="rtl"');
    }
  });

  it('asks no browser to offer a translation of any page', () => {
    for (const page of [html, ...Object.values(pages)]) {
      expect(page).toContain('<html lang="ar" dir="rtl" translate="no">');
      expect(page).toContain('<meta name="google" content="notranslate">');
    }
  });

  it('opens with a card for each occasion page and each guide', () => {
    for (const path of [...sectionPages, ...guidePages]) {
      expect(html).toMatch(cardTo(`/${path}/`));
    }
    expect(html).not.toContain('/ma-lam-yathbut/');
    expect(html.match(/class="occasion-card /gu)).toHaveLength(
      OCCASION_IDS.length + guidePages.length
    );
    expect(html.match(/occasion-card--lead/gu)).toHaveLength(1);
    expect(html.match(/occasion-card--row/gu)).toHaveLength(
      OCCASION_IDS.length + guidePages.length - 1
    );
  });

  it('moves the same for every reader, whatever the device asks', () => {
    expect(all + css).not.toContain('prefers-reduced-motion');
  });

  it('opens the next page at once, with no transition to swallow a tap', () => {
    expect(all + css).not.toContain('view-transition');
  });

  it('gives a page with a color its tone on the body, over a layer behind its top', () => {
    const guides = GUIDE_IDS.map((guide, index) => ({
      id: guidePages[index]!,
      color: GUIDES[guide].color,
    }));
    for (const { id, color } of [
      ...OCCASIONS.map((occasion, index) => ({ id: sectionPages[index]!, color: occasion.color })),
      ...guides,
    ]) {
      expect(own(id)).toMatch(
        new RegExp(
          `<body class="tone" style="--tone: ${color}"> ?<a class="skip-link[^"]*"[^<]*</a> ?<div class="page">`,
          'u'
        )
      );
    }
    expect(own('ind-al-nawm/ayat-al-kursi')).toMatch(
      /<body class="tone" style="--tone: #[0-9a-f]{6}"> ?<a class="skip-link[^"]*"[^<]*<\/a> ?<div class="page">/u
    );
    for (const page of [html, notFound]) {
      expect(page).toContain('<body>');
      expect(page).not.toContain('class="page"');
    }
    expect(css).toMatch(/\.page:{1,2}before\{[^}]*position:fixed/u);
  });

  it('gives each occasion its own page with one heading and a way back', () => {
    for (const id of OCCASION_IDS) {
      const page = pages[id]!;
      expect(page.match(/<h1[ >]/gu)).toHaveLength(1);
      expect(page).toMatch(
        /<nav class="bar surface surface--stage" aria-label="التنقل">\s*<div class="bar__inner container">\s*<a class="bar__brand text text--title text--current" href="\/" aria-label="وِردي، الرئيسية">/u
      );
    }
  });

  it('ends each list page with the other sections, never itself', () => {
    const sections = SECTION_IDS;
    for (const id of sections) {
      const page = own(id);
      const related = page.match(/<nav class="related container"[\s\S]*?<\/nav>/gu)!;
      expect(related).toHaveLength(1);
      const links = [...related[0].matchAll(/<a class="occasion-card [^"]*" href="([^"]+)"/gu)];
      expect(links.map(([, href]) => href)).toEqual(
        sections.filter((other) => other !== id).map((other) => `/${other}/`)
      );
      expect(page.slice(page.indexOf('</main>'))).toContain('<nav class="related container"');
    }
    expect(css).toMatch(
      /\.card-grid--featured,\.card-grid--compact\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)\}/u
    );
    expect(css).not.toMatch(/\.card-grid--compact>li\{flex:/u);
    expect(css).toMatch(
      /\.occasion-card--compact \.occasion-card__stage\{[^}]*height:calc\(\(100cqi - 3 \* var\(--space-6\)\) \/ 8\)/u
    );
  });

  it('opens a menu of every section from an icon in the bar of each page but home and the 404 page', () => {
    const sections: ReadonlyArray<string> = [
      ...SECTION_IDS.filter((id) => !isGuide(id)),
      ...SECTION_IDS.filter((id) => isGuide(id)),
    ];
    for (const path of [...sections, 'ind-al-nawm/ayat-al-kursi']) {
      const bar = barOf(own(path));
      expect(bar).toMatch(
        /<button type="button" aria-label="الأقسام" data-sheet-open="sections" class="button button--icon [^"]*section-menu__button">\s*<svg class="icon/u
      );
      const panel = bar.match(
        /<dialog class="section-menu__panel[^"]*" id="sections" aria-label="الأقسام" data-sheet data-expandable autofocus>[\s\S]*?<\/dialog>/u
      )![0];
      const links = [
        ...panel.matchAll(/<a class="section-menu__link[^"]*" href="([^"]+)"[^>]*>/gu),
      ];
      expect(links.map(([, href]) => href)).toEqual(sections.map((other) => `/${other}/`));
      const current = links.filter(([tag]) => tag.includes('aria-current="page"'));
      expect(current.map(([, href]) => href)).toEqual(sections.includes(path) ? [`/${path}/`] : []);
    }
    expect(barOf(html)).not.toContain('section-menu');
    expect(barOf(notFound)).not.toContain('section-menu');
    expect(css).toMatch(/\.section-menu__panel::backdrop\{background:0 0\}/u);
  });

  it('keeps one bar and one height at the top of every page', () => {
    for (const path of ['ind-al-nawm', 'ind-al-nawm/ayat-al-kursi', ...guidePages]) {
      const page = own(path);
      expect(page.match(/<nav class="bar[ "]/gu)).toHaveLength(1);
      expect(page.match(/<div class="banner__inner container">/gu)).toHaveLength(1);
    }
    for (const path of ['ind-al-nawm/ayat-al-kursi']) {
      expect(own(path)).toMatch(/<p class="banner__lede[^"]*">[^<]+<\/p>/u);
    }
    for (const path of ['ind-al-nawm', ...guidePages]) {
      expect(own(path)).not.toContain('class="banner__lede');
    }
    expect(css).toMatch(/\.banner__inner\{[^}]*height:var\(--size-banner\)/u);
    expect(css).toMatch(/\.hero\{[^}]*height:var\(--size-banner\)/u);
    expect(css).not.toContain('backdrop-filter');
  });

  it('ships both wird variants, and strikes neither', () => {
    const page = pages['al-sabah-wa-al-masa']!;
    expect(page).toContain('class="variant-text variant-text--sabah"');
    expect(page).toContain('class="variant-text variant-text--masaa"');
    expect(css).not.toContain('line-through');
  });

  it('inlines the wird script, and switches to the evening at noon', () => {
    expect(html).toMatch(/<script>[\s\S]*?dataset\.wird[\s\S]*?<\/script>/u);
    expect(html).toContain("return hour < 12 ? 's' : 'm'");
  });

  it('switches the form in place, and keeps the choice until the next form is due', () => {
    expect(html).toContain("sessionStorage.setItem('wird', period() + form)");
    expect(html).toContain('saved[0] === period() ? saved[1] : null');
    expect(html).not.toContain('form.hash');
  });

  it.each([
    ['?view=m&w=s', 's'],
    ['?show=s&w=m', 'm'],
    ['?w=m&utm_source=x', 'm'],
  ])('reads the form from the w parameter alone, in %s', async (query, form) => {
    const page = await openedAt('al-sabah-wa-al-masa', query);
    expect(page.document.documentElement.dataset['wird']).toBe(form);
    await page.happyDOM.close();
  });

  it('drops only the w parameter when the reader switches the form', async () => {
    const page = await openedAt('al-sabah-wa-al-masa', '?utm_source=x&w=s#top');
    const evening = page.document.querySelector('[data-wird-form="m"]');
    if (!(evening instanceof page.HTMLElement)) throw new TypeError('no evening switch');
    evening.click();
    expect(page.document.documentElement.dataset['wird']).toBe('m');
    expect(page.location.search).toBe('?utm_source=x');
    expect(page.location.hash).toBe('#top');
    await page.happyDOM.close();
  });

  it('listens for touches, passively, so iOS Safari shows the press state', () => {
    expect(html).toMatch(
      /<script>[\s\S]*?addEventListener\('touchstart', function \(\) \{\}, \{ passive: true \}\)[\s\S]*?<\/script>/u
    );
  });

  it('applies a saved theme before the first paint, and hides the buttons without script', () => {
    const head = html.match(/<head>([\s\S]*?)<\/head>/u)![1]!;
    expect(head).toMatch(/<script>[\s\S]*?localStorage\.getItem\('theme'\)[\s\S]*?<\/script>/u);
    expect(head).toMatch(
      /<noscript><style>\s*\[data-theme-toggle\],\s*\[data-wird-switch\],\s*\[data-copy\],\s*\[data-search-open\],\s*\[data-sheet-open\],\s*\[data-counter\]\s*\{\s*display: none !important;\s*\}\s*<\/style><\/noscript>/u
    );
  });

  it('puts the counter on each occasion page and each dhikr page, and on no other page', () => {
    for (const path of [...sectionPages, 'ind-al-nawm/ayat-al-kursi']) {
      const page = own(path);
      expect(page.match(/ data-count-add/gu)).toHaveLength(1);
      expect(page.match(/ data-count-reset/gu)).toHaveLength(1);
      expect(barOf(page)).not.toContain('data-count');
    }
    for (const page of [html, notFound, ...guidePages.map((path) => own(path)), own(hadiths[0]!)]) {
      expect(page).not.toMatch(/ data-count/u);
    }
  });

  it('opens جوامع الدعاء with الحمد and closes it and الصباح والمساء with الصلاة الإبراهيمية of كل وقت', () => {
    const cardsOf = (path: string) =>
      [...own(path).matchAll(/<li[^>]* id="([a-z0-9-]+)"/gu)].map((match) => match[1]);
    const jawami = cardsOf('jawami-al-dua');
    const sabah = cardsOf('al-sabah-wa-al-masa');
    expect([jawami.at(0), jawami.at(-1), sabah.at(-1)]).toEqual([
      'afdal-al-dua',
      'al-salat-al-ibrahimiyyah',
      'al-salat-al-ibrahimiyyah',
    ]);
    expect(new Set(jawami).size).toBe(jawami.length);
    expect(new Set(sabah).size).toBe(sabah.length);
    expect(own('jawami-al-dua')).toContain('href="/kull-waqt/afdal-al-dua/"');
    expect(own('al-sabah-wa-al-masa')).toContain('href="/kull-waqt/al-salat-al-ibrahimiyyah/"');
    expect(own('al-sabah-wa-al-masa')).not.toContain(
      '/al-sabah-wa-al-masa/al-salat-al-ibrahimiyyah/'
    );
  });

  it('says «عد» on the counter until the first tap, and rolls it out on that tap', () => {
    const count = own('al-sabah-wa-al-masa').match(
      /<button[^>]* data-count-add[^>]*>([\s\S]*?)<\/button>/u
    )![1]!;
    expect(count).toContain('<span>عد</span>');
    expect(count).not.toContain('<svg');
    expect(css).toMatch(/:root\[data-count=on\] \.counter__word>\*\{animation:counter-roll-out /u);
  });

  it('glides to a group after a tap on its link, and opens a page at a place at once', async () => {
    expect(css).toMatch(/:root\[data-glide\]\{scroll-behavior:smooth\}/u);
    expect(css).not.toMatch(/html\{[^}]*scroll-behavior/u);
    const page = await openedAt('al-sabah-wa-al-masa', '#sayyid-al-istighfar');
    const root = page.document.documentElement;
    expect(root.dataset['glide']).toBeUndefined();
    const link = page.document.querySelector('.group-index a');
    if (!(link instanceof page.HTMLElement)) throw new TypeError('no group link');
    link.click();
    expect(root.dataset['glide']).toBe('');
  });

  it('counts each tap on the page up to ٩٩٩٩, keeps nothing, and starts again at zero on reset', async () => {
    const page = await openedAt('al-sabah-wa-al-masa', '');
    const { document, localStorage } = page;
    const root = document.documentElement;
    page.fetch = () => Promise.resolve(new page.Response(''));
    const press = (name: string) => {
      const button = document.querySelector(`[data-count-${name}]`);
      if (!(button instanceof page.HTMLElement)) throw new TypeError(`no ${name} button`);
      button.click();
    };
    const shown = () => document.querySelector('[data-count-said]')?.textContent;
    expect(root.dataset['count']).toBeUndefined();
    for (let tap = 0; tap < 12; tap += 1) press('add');
    expect([root.dataset['count'], shown(), localStorage.length]).toEqual(['on', '١٢', 0]);
    press('reset');
    expect([root.dataset['count'], shown()]).toEqual([undefined, '']);
    for (let tap = 0; tap < 10; tap += 1) press('add');
    const rolled = (roll: string) =>
      [...document.querySelectorAll(`[data-count-digits] [data-roll="${roll}"]`)].map(
        (digit) => digit.textContent
      );
    expect([shown(), rolled('out'), rolled('in')]).toEqual(['١٠', ['٩'], ['١', '٠']]);
    press('add');
    expect([shown(), rolled('out'), rolled('in')]).toEqual(['١١', ['٠'], ['١']]);
    for (let tap = 0; tap < 9999; tap += 1) press('add');
    expect(shown()).toBe('٩٩٩٩');
    await page.happyDOM.close();
  });

  it('sends the taps of a page and its path once, when the reader leaves it or hides it, and nothing more', async () => {
    const page = await openedAt('al-sabah-wa-al-masa', '');
    const { document } = page;
    const sent: Array<[string, unknown]> = [];
    page.fetch = (url: unknown, options?: unknown) => {
      sent.push([String(url), options]);
      return Promise.reject(new Error('offline'));
    };
    let state = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
    const press = (name: string, times = 1) => {
      const button = document.querySelector(`[data-count-${name}]`);
      if (!(button instanceof page.HTMLElement)) throw new TypeError(`no ${name} button`);
      for (let tap = 0; tap < times; tap += 1) button.click();
    };
    const hide = () => {
      state = 'hidden';
      document.dispatchEvent(new page.Event('visibilitychange'));
      state = 'visible';
      document.dispatchEvent(new page.Event('visibilitychange'));
    };
    const leave = () => page.dispatchEvent(new page.Event('pagehide'));
    hide();
    leave();
    expect(sent).toEqual([]);
    press('add', 12);
    press('reset');
    press('add', 11);
    expect(sent).toEqual([]);
    hide();
    expect(sent).toEqual([[sentFrom(23), { keepalive: true, cache: 'no-store' }]]);
    hide();
    leave();
    press('reset');
    expect(sent).toHaveLength(1);
    press('add', 2);
    leave();
    hide();
    expect(sent.map(([url]) => url)).toEqual([sentFrom(23), sentFrom(2)]);
    press('add', 9999);
    expect(sent).toHaveLength(2);
    press('reset');
    press('add', 5);
    expect(sent.map(([url]) => url).slice(2)).toEqual([sentFrom(9999)]);
    hide();
    expect(sent.map(([url]) => url).slice(2)).toEqual([sentFrom(9999), sentFrom(3)]);
    for (const [url] of sent) {
      expect(tapsOf(new URL(url, SITE.url).search)).toEqual(
        Option.some({
          key: '/al-sabah-wa-al-masa/',
          count: Number(new URL(url, SITE.url).searchParams.get('n')),
        })
      );
    }
    await page.happyDOM.close();
  });

  it('sends from a dhikr page its own path, counted for its section, and nothing from a page with no button', async () => {
    const dhikr = await leftAfter('ind-al-nawm/ayat-al-kursi', 3);
    expect(dhikr.urls).toEqual([`${TAPS_PATH}?n=3&p=%2Find-al-nawm%2Fayat-al-kursi%2F`]);
    expect(tapsOf(new URL(dhikr.urls[0]!, SITE.url).search)).toEqual(
      Option.some({ key: '/ind-al-nawm/', count: 3 })
    );
    const others = ['', 'sunan-al-jumuah', 'al-tibb-al-nabawi', 'bila-ittisal'];
    const left = await Promise.all(others.map((path) => leftAfter(path, 0)));
    expect(left).toEqual(others.map(() => ({ urls: [], hasButton: false })));
  });

  it('serves an empty file for the taps, kept by no cache, the service worker, or the sitemap', () => {
    expect(readFileSync(join(DIST, TAPS_PATH), 'utf8')).toBe('');
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    expect(headers).toContain(`\n${TAPS_PATH}\n  Cache-Control: no-store\n`);
    expect(readFileSync(join(DIST, 'service-worker.js'), 'utf8')).not.toContain(TAPS_PATH);
    expect(readFileSync(join(DIST, 'sitemap.xml'), 'utf8')).not.toContain(TAPS_PATH);
    expect(readFileSync(join(DIST, '_redirects'), 'utf8')).not.toContain(TAPS_PATH);
    expect(pages['al-sabah-wa-al-masa']).toContain(
      `fetch(\`${TAPS_PATH}?n=\${taps}&p=\${encodeURIComponent(location.pathname)}\``
    );
  });

  it('forgets a saved theme once it matches the device again, and says whether dark is on', () => {
    const head = html.match(/<head>([\s\S]*?)<\/head>/u)![1]!;
    expect(head).toMatch(/<script>[\s\S]*?localStorage\.removeItem\('theme'\)[\s\S]*?<\/script>/u);
    expect(head).toMatch(/<script>[\s\S]*?setAttribute\('aria-pressed'[\s\S]*?<\/script>/u);
  });

  it('puts the theme button and the GitHub link in the footer of every page, as quiet text', () => {
    const every = [
      html,
      notFound,
      ...Object.values(pages),
      ...guidePages.map((id) => own(id)),
      own('ind-al-nawm/ayat-al-kursi'),
    ];
    for (const page of every) {
      const footer = page.match(/<footer class="site-footer">[\s\S]*?<\/footer>/u)![0];
      const tools = footer.match(/<p class="site-footer__tools[^"]*">([\s\S]*?)<\/p>/u)![1]!;
      expect(tools.replaceAll(/\s+/gu, ' ').trim()).toBe(
        '<button type="button" data-hover="line" aria-pressed="false" data-theme-toggle="true" class="button button--text control control--inside text text--fine text--current"><span data-ring> المظهر </span></button><span aria-hidden="true">·</span><a class="site-footer__link" href="https://github.com/raaqimorg/wirdy" rel="noopener" data-hover="line"><span data-ring>قتهب</span></a>'
      );
      expect(footer).toMatch(/<p class="site-footer__tools text text--fine text--muted">/u);
      expect(page.split('data-theme-toggle=').length - 1).toBe(1);
      expect(page.split('href="https://github.com/raaqimorg/wirdy"').length - 1).toBe(1);
      expect(page).not.toContain(
        '<svg class="icon icon--line" viewBox="0 0 24 24" stroke-width="2"'
      );
    }
    expect(css).toMatch(/\.text--muted\{color:var\(--color-ink-muted\)/u);
  });

  it('names the section over the title of a dhikr, as the way back to its place', () => {
    expect(own('ind-al-nawm/ayat-al-kursi')).toMatch(
      /<a class="banner__up" href="\/ind-al-nawm\/#ayat-al-kursi" data-hover="line">\s*<span data-ring>\s*<svg[\s\S]*?<span>عند النوم<\/span>/u
    );
  });

  it('says the section once at the top of a dhikr, unless a group is named after it', () => {
    const repeats = contentFiles.flatMap((file) => {
      const { path } = pageOf(file);
      const top = own(path).match(/<header class="banner[\s\S]*?<\/header>/u)![0];
      const up = top.match(
        /<a class="banner__up"[^>]*>\s*<span data-ring>\s*<svg[\s\S]*?<span>([^<]+)</u
      )![1]!;
      const lede = top.match(/<p class="banner__lede[^"]*">([^<]+)</u)![1]!;
      const first = lede.split('، ')[0]!;
      const groups = [
        ...own(path.split('/')[0]!).matchAll(
          /<h2 class="text text--heading"[^>]*>\s*([^<]+?)\s*</gu
        ),
      ].map((match) => match[1]);
      return first.includes(up) && !groups.includes(first) ? [`${path}: ${lede}`] : [];
    });
    expect(repeats).toEqual([]);
  });

  it('gives a card only its named labels, in one order, each with one meaning', () => {
    const order = ['entry__name', 'entry__lead', 'entry__how', 'entry__rawi'];
    const cards = [...Object.values(pages), ...guidePages.map((id) => own(id))].flatMap((page) =>
      [...page.matchAll(/<div class="entry__main">([\s\S]*?)<div class="entry__text[^"]*">/gu)].map(
        (match) => match[1]!
      )
    );
    expect(cards.length).toBeGreaterThan(expected);
    const labels = cards.map((card) =>
      [...card.matchAll(/<(?:h[2-4]|p) class="(entry__[a-z]+)[ "]/gu)].map((match) => match[1]!)
    );
    for (const found of labels) {
      expect(found).toEqual(order.filter((label) => found.includes(label)));
    }
    const counts = cards.flatMap((card) =>
      [
        ...card.matchAll(
          /<span class="entry__count text text--label text--tone">([^<]+)<\/span>/gu
        ),
      ].map((match) => match[1]!)
    );
    expect(counts.length).toBeGreaterThan(0);
    for (const count of counts) {
      expect(count).toMatch(/^(?:[٠-٩]+ (?:مرة|مرات)|مرتان)$/u);
    }
    const leads = cards.flatMap((card) =>
      [...card.matchAll(/<p class="entry__lead[^"]*">([\s\S]*?)<\/p>/gu)].map((match) => match[1]!)
    );
    for (const lead of leads) {
      expect(
        plain(
          lead.replace(/<span class="entry__count text text--label text--tone">[^<]+<\/span>/u, '')
        )
      ).not.toMatch(/[٠-٩]|(?:^|\s)(?:مرة|مرات|مرتان)(?:\s|$)|تقرأ/u);
    }
    const rawis = cards.flatMap((card) =>
      [...card.matchAll(/<p class="entry__rawi text text--note text--muted">([^<]+)<\/p>/gu)].map(
        (match) => match[1]!
      )
    );
    expect(rawis.length).toBe(hadiths.length);
    for (const rawi of rawis) expect(rawi).toMatch(/^عن /u);
    expect(all).not.toMatch(/class="badge[^"]*">١ مرة/u);
  });

  it('counts the adhkar of the time that shows', () => {
    const page = pages['al-sabah-wa-al-masa']!;
    const kicker = page.match(/<p class="banner__kicker[^"]*">[\s\S]*?<\/p>/u)![0];
    const total = countOf('al-sabah-wa-al-masa');
    expect(kicker).toContain(
      `<span class="variant-text variant-text--sabah">${adhkarLabel(total - onlyAt('masaa'))}</span>`
    );
    expect(kicker).toContain(
      `<span class="variant-text variant-text--masaa">${adhkarLabel(total - onlyAt('sabah'))}</span>`
    );
  });

  it('names a dhikr by the form that shows', () => {
    expect(own('al-sabah-wa-al-masa/allahumma-bika-asbahna')).toMatch(
      /<h1 class="banner__title[^"]*">\s*<span class="variant-text variant-text--sabah">اللهم بك أصبحنا<\/span>\s*<span class="variant-text variant-text--masaa">اللهم بك أمسينا<\/span>/u
    );
  });

  it('draws the home mark in its own inks', () => {
    const home = html.match(/<svg class="mark"[\s\S]*?<\/svg>/u)![0];
    expect([...new Set([...home.matchAll(/ fill="([^"]+)"/gu)].map(([, ink]) => ink))]).toEqual([
      PALETTE.petal,
      PALETTE.disc,
    ]);
  });

  it('lays the home mark over one in the bar ink, and no other bar', () => {
    const home = barOf(html);
    expect(home).toMatch(/<nav class="bar bar--home surface surface--paper"/u);
    const [colored, inked = ''] = home.match(/<svg class="mark[ "][\s\S]*?<\/svg>/gu)!;
    expect(inked).toMatch(/^<svg class="mark bar__plain"/u);
    expect(new Set([...inked.matchAll(/ fill="([^"]+)"/gu)].map(([, ink]) => ink))).toEqual(
      new Set(['currentColor', PALETTE.shade])
    );
    expect(petals(inked)).toEqual(petals(colored));
    for (const path of sectionPages) {
      expect(barOf(own(path))).not.toMatch(/bar--home|bar__plain/u);
    }
  });

  it('lets the emblem of every home card and every banner enter, and no other', () => {
    const cards = [...html.matchAll(/<svg class="emblem occasion-card__emblem"[^>]*>/gu)];
    expect(cards).toHaveLength(OCCASION_IDS.length + guidePages.length);
    for (const [svg] of cards) expect(svg).toContain('data-live');
    for (const path of [...sectionPages, ...guidePages]) {
      const page = own(path);
      const banner = page.match(/<header class="banner[\s\S]*?<\/header>/u)![0];
      expect(banner).toMatch(/<svg class="emblem"[^>]*data-live/u);
      expect(banner.match(/data-enter="/gu)).toHaveLength(1);
      expect(page.match(/<svg [^>]*data-live/gu)).toHaveLength(1);
    }
  });

  it('enters a lit shape each time its emblem is half in view, and resets it once out of view', () => {
    expect(html).toMatch(/<script>[\s\S]*?root\.dataset\.emblems = ''[\s\S]*?<\/script>/u);
    expect(html).toContain('threshold: [0, 0.5]');
    expect(html).toContain('delete dataset.shown');
    expect(css).toMatch(
      /:root\[data-emblems\] \.emblem\[data-live\]:not\(\[data-shown\]\) \[data-enter\]\{opacity:0\}/u
    );
  });

  it('switches between the morning and the evening form, and marks the one that shows', () => {
    const page = pages['al-sabah-wa-al-masa']!;
    const group = page.match(/<div class="wird-switch[^"]*" role="group"[\s\S]*?<\/div>/u)![0];
    expect(group).toContain(
      '<a class="wird-switch__option surface surface--segment text text--control" href="?w=s" data-wird-form="s" data-hover="fill">الصباح</a>'
    );
    expect(group).toContain(
      '<a class="wird-switch__option surface surface--segment text text--control" href="?w=m" data-wird-form="m" data-hover="fill">المساء</a>'
    );
    expect(page).toMatch(/<script>[\s\S]*?setAttribute\('aria-current'[\s\S]*?<\/script>/u);
  });

  it('lists the groups of each page, each with a Latin link', () => {
    for (const id of OCCASION_IDS) {
      const groups = [...pages[id]!.matchAll(/<h2 class="text text--heading" id="([^"]+)"/gu)];
      expect(groups.length).toBeGreaterThan(0);
      for (const [, at] of groups) expect(at).toMatch(/^[a-z][a-z0-9-]*$/u);
      const jumps = pages[id]!.match(/<nav class="group-index"[\s\S]*?<\/nav>/u)![0];
      expect([...jumps.matchAll(/href="#([^"]+)"/gu)].map(([, at]) => at)).toEqual(
        groups.map(([, at]) => at)
      );
    }
    const shipped = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.html'))
      .map((file) => readFileSync(join(DIST, file), 'utf8'))
      .join('');
    expect(shipped.match(/href="[^"]*#[^"]*[^ -~][^"]*"/gu) ?? []).toEqual([]);
  });

  it('shows the forms of tasbih as one choice of four, each phrase with its count', () => {
    const page = pages['bad-al-salah']!;
    expect(page.match(/<li class="choices__item"/gu)).toHaveLength(4);
    expect(page).toContain('تكفي واحدة منها');
    const counts = page.match(/<span class="badge [^"]*">\s*[٠-٩]+/gu)!;
    expect(counts.map((c) => c.match(/[٠-٩]+$/u)![0]).join(' ')).toBe(
      '٣٣ ٣٣ ٣٣ ٣٣ ٣٣ ٣٤ ١٠ ١٠ ١٠ ٢٥ ٢٥ ٢٥ ٢٥'
    );
  });

  it('numbers no card', () => {
    expect(css).not.toContain('counter(');
  });

  it('hides a dhikr of the other time, in a list only, unless a link points at it', () => {
    const alone = own('al-sabah-wa-al-masa/asbahna-ala-fitrat-al-islam');
    expect(pages['al-sabah-wa-al-masa']).toContain('entry--masaa');
    expect(alone).not.toContain('entry--masaa');
    expect(css).toMatch(/\.entry--masaa:not\(:target\)[^{]*\{[^}]*display:none/u);
  });

  it('gives each dhikr on an occasion page a heading, shown or hidden', () => {
    for (const id of OCCASION_IDS) {
      expect(
        pages[id]!.match(/<h[234] class="(visually-hidden|entry__name text text--kicker)">/gu)
      ).toHaveLength(shownOn(id));
    }
  });

  it('names no form on a page whose adhkar have one form', () => {
    for (const id of OCCASION_IDS.filter((other) => other !== 'al-sabah-wa-al-masa')) {
      expect(pages[id]).not.toMatch(/class="wird-switch[ "]/u);
    }
  });

  it('holds the text of each takhrij link in its own span, as tall as a touch target', () => {
    const links = (all.match(/<a class="takhrij"[^>]*>[\s\S]*?<\/a>/gu) ?? []).filter(
      (link) => !link.includes('href="https://tanzil.net/"')
    );
    expect(links.length).toBe(takhrijLinks);
    for (const link of links)
      expect(link).toMatch(/^<a [^>]*><span data-ring><span class="takhrij__text">/u);
    expect(css).toMatch(/\.takhrij\{[^}]*min-height:var\(--size-touch\)/u);
    expect(css).toMatch(/\.takhrij\{[^}]*overflow-wrap:anywhere/u);
  });

  it('writes no takhrij with a middle dot', () => {
    const values = (
      all.match(
        /<a class="takhrij"[^>]*><span data-ring><span class="takhrij__text">[^<]*<\/span>/gu
      ) ?? []
    ).filter((value) => !value.includes('href="https://tanzil.net/"'));
    expect(values.length).toBe(takhrijLinks);
    for (const value of values) expect(value).not.toContain('·');
  });

  it('keeps the Tanzil notice in the repository', () => {
    const notice = readFileSync(join(process.cwd(), 'NOTICE'), 'utf8');
    expect(notice).toContain('Copyright (C) 2007-2021 Tanzil Project');
    expect(notice).toContain('CHANGING IT IS NOT ALLOWED');
  });

  it('opens every footer with the dedication, centered above its tools', () => {
    for (const page of [html, ...Object.values(pages), notFound]) {
      const footer = page.match(/<footer class="site-footer">([\s\S]*?)<\/footer>/u)![1]!;
      expect(footer.trim()).toMatch(
        /^<p class="site-footer__line[^"]*">\s*صدقة جارية عن شروق\s*<\/p>\s*<p class="site-footer__tools[^"]*">/u
      );
    }
    expect(css).toMatch(/\.site-footer__tools\{[^}]*justify-content:center/u);
  });

  it('leaves no unparsed variant markers', () => {
    expect(all).not.toContain('{{');
  });

  it('renders every ذكر in the collection once', () => {
    const items =
      Object.values(pages)
        .join('')
        .match(/<li class="entry[ "]/gu) ?? [];
    expect(items.length).toBe(expected + borrowed.length);
  });

  it('links every ذكر to a dorar.net hadith page', () => {
    const links =
      Object.values(pages)
        .join('')
        .match(/href="https:\/\/dorar\.net\/(hadith\/sharh|h)\/[A-Za-z0-9]+"/gu) ?? [];
    expect(links.length).toBe(takhrijLinks);
  });

  it('declares one canonical URL per page, matching og:url', () => {
    const urls = [
      ['https://wirdy.site/', html] as const,
      ...OCCASIONS.map(({ id, path }) => [`https://wirdy.site${path}`, pages[id]!] as const),
    ];
    for (const [url, page] of urls) {
      expect(page.match(/rel="canonical"/gu)).toHaveLength(1);
      expect(page).toContain(`<link rel="canonical" href="${url}"`);
      expect(page).toContain(`<meta property="og:url" content="${url}"`);
    }
  });

  it('gives each page its own title', () => {
    const titles = [html, ...Object.values(pages)].map(
      (page) => page.match(/<title>([^<]+)<\/title>/u)![1]
    );
    expect(new Set(titles).size).toBe(titles.length);
    expect(pages['ind-al-nawm']).toContain('<title>أذكار النوم | وِردي</title>');
  });

  it('names a dhikr or hadith page by its headline alone, with no section', () => {
    expect(own('ind-al-nawm/bismika-allahumma-amutu-wa-ahya')).toContain(
      '<title>باسمك اللهم أموت وأحيا | وِردي</title>'
    );
    expect(own('sunan-al-jumuah/arba-rakaat')).toContain(
      '<title>إذا صلى أحدكم الجمعة فليصل بعدها أربعًا | وِردي</title>'
    );
  });

  it('points a dhikr said in more than one place to the page CANONICAL_PAGES names, and shares its own', () => {
    const first = 'https://wirdy.site/al-sabah-wa-al-masa/ayat-al-kursi/';
    for (const path of ['al-sabah-wa-al-masa', 'ind-al-nawm', 'bad-al-salah']) {
      const page = own(`${path}/ayat-al-kursi`);
      expect(page).toContain(`<link rel="canonical" href="${first}"`);
      expect(page).toContain(
        `<meta property="og:url" content="https://wirdy.site/${path}/ayat-al-kursi/"`
      );
    }
    expect(own('ind-al-nawm/bismika-allahumma-amutu-wa-ahya')).toContain(
      '<link rel="canonical" href="https://wirdy.site/ind-al-nawm/bismika-allahumma-amutu-wa-ahya/"'
    );
  });

  it('names the home page by its topic first and the brand last', () => {
    expect(html).toContain('<title>أذكار اليوم والليلة | وِردي</title>');
  });

  it('describes each occasion page with its count, in a snippet that fits the results page', () => {
    for (const { id, title } of OCCASIONS) {
      const description = metaOf(pages[id]!, 'name', 'description')!;
      expect(description.startsWith(`${title}: ${adhkarLabel(countOf(id))} `)).toBe(true);
      expect(description.length).toBeGreaterThanOrEqual(90);
      expect(description.length).toBeLessThanOrEqual(160);
      expect(metaOf(pages[id]!, 'property', 'og:description')).toBe(description);
    }
  });

  it('points the opengraph card at an absolute image that is actually shipped', () => {
    expect(metaOf(html, 'property', 'og:image')).toBe(`https://wirdy.site/${homeCardFile()}`);
    expect(existsSync(join(DIST, homeCardFile()))).toBe(true);
  });

  it('offers each section page its posters in every format and theme, each one shipped', () => {
    for (const [id, page] of [
      ...OCCASION_IDS.map((occasion) => [occasion, pages[occasion]!]),
      ...GUIDE_IDS.map((guide, index) => [guide, own(guidePages[index]!)]),
    ]) {
      const data = /data-posters="([^"]+)"/u.exec(page!)?.[1] ?? '{}';
      const times: Record<string, Record<string, [string, string]>> = JSON.parse(
        data.replaceAll('&quot;', '"').replaceAll('&amp;', '&')
      );
      const files = Object.values(times).flatMap((set) => Object.values(set));
      const missing = files.filter(([href]) => !existsSync(join(DIST, href)));
      expect({ id, files: files.length, missing }).toEqual({
        id,
        files: id === 'al-sabah-wa-al-masa' ? 18 : 9,
        missing: [],
      });
    }
  });

  it('lets Tab reach every row of the poster menu, with one row checked in each group', () => {
    for (const [id, page] of [
      ...OCCASION_IDS.map((occasion) => [occasion, pages[occasion]!]),
      ...GUIDE_IDS.map((guide, index) => [guide, own(guidePages[index]!)]),
    ]) {
      const groups = [...page!.matchAll(/role="radiogroup"[^>]*>([\s\S]*?)<\/div>/gu)];
      const rows = groups.map(([, group]) =>
        [...group!.matchAll(/<button[^>]*>/gu)].map(([tag]) => tag)
      );
      expect({ id, groups: rows.length }).toEqual({ id, groups: 2 });
      for (const row of rows.flat()) expect(row).not.toContain('tabindex');
      expect({
        id,
        checked: rows.map(
          (group) => group.filter((tag) => tag.includes('aria-checked="true"')).length
        ),
      }).toEqual({ id, checked: [1, 1] });
    }
  });

  it('heads each menu of the bar with its title and a button that closes it, lets only the section menu grow, and ends the poster menu in its save button alone', () => {
    for (const occasion of OCCASION_IDS) {
      const page = pages[occasion]!;
      for (const [id, title, grows] of [
        ['sections', 'الأقسام', ' data-expandable'],
        ['posters', 'صورة للمشاركة', ''],
      ]) {
        expect(page).toMatch(
          new RegExp(
            `<dialog class="[\\w-]+__panel[^"]*" id="${id}" aria-label="${title}" data-sheet${grows} autofocus><div class="[\\w-]+__head" data-sheet-handle>[\\s\\S]*?text--strong">${title}</p><button type="button" aria-label="إغلاق" data-sheet-close`,
            'u'
          )
        );
      }
      expect(page).toMatch(
        /<div class="poster-menu__foot"><span[^>]*><\/span><a class="poster-menu__save[^"]*"[^>]*>(?:<svg[\s\S]*?<\/svg>)+<span class="answer__label--idle">حفظ الصورة<\/span><span class="answer__label--done" data-answer="yes">تم<\/span><\/a><\/div>/u
      );
    }
  });

  it('gives each section page its own card, named by what it prints, the size of the home card', () => {
    for (const [id, page] of [
      ...OCCASION_IDS.map((occasion) => [occasion, pages[occasion]!]),
      ...GUIDE_IDS.map((guide, index) => [guide, own(guidePages[index]!)]),
    ]) {
      const url = metaOf(page!, 'property', 'og:image')!;
      expect(url).toMatch(
        new RegExp(`^https://wirdy\\.site/opengraph/${id}-[0-9a-f]{8}\\.png$`, 'u')
      );
      expect(metaOf(page!, 'name', 'twitter:image')).toBe(url);
      expect(pngSize(url.replace(SITE.url, ''))).toEqual([2400, 1260]);
    }
  });

  it('keeps the card at 2x the platform minimum so it stays sharp on retina', () => {
    const png = readFileSync(join(DIST, homeCardFile()));
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    expect([width, height]).toEqual([2400, 1260]);
    expect(width / height).toBeCloseTo(1200 / 630, 3);
    expect(html).toMatch(new RegExp(`<meta property="og:image:width" content="${width}"`, 'u'));
    expect(html).toMatch(new RegExp(`<meta property="og:image:height" content="${height}"`, 'u'));
  });

  it('keeps every description within 200 characters, so a preview cuts little of it', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    for (const file of files) {
      const page = readFileSync(join(DIST, file), 'utf8');
      const description = unescaped(metaOf(page, 'name', 'description')!);
      expect({ file, length: description.length }).toEqual({
        file,
        length: Math.min(description.length, 200),
      });
    }
  });

  it('says the same title, description, and card in every tag of every head', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    for (const file of files) {
      const page = readFileSync(join(DIST, file), 'utf8');
      const title = unescaped(page.match(/<title>([^<]+)<\/title>/u)![1]!);
      const description = unescaped(metaOf(page, 'name', 'description')!);
      const image = metaOf(page, 'property', 'og:image')!;
      expect(title.endsWith(` | ${SITE.name}`)).toBe(true);
      for (const [attr, name] of [
        ['property', 'og:title'],
        ['name', 'twitter:title'],
        ['property', 'og:image:alt'],
        ['name', 'twitter:image:alt'],
      ]) {
        expect(unescaped(metaOf(page, attr!, name!)!)).toBe(title);
      }
      expect(unescaped(metaOf(page, 'property', 'og:description')!)).toBe(description);
      expect(unescaped(metaOf(page, 'name', 'twitter:description')!)).toBe(description);
      expect(metaOf(page, 'name', 'twitter:image')).toBe(image);
      expect(metaOf(page, 'name', 'twitter:site')).toBe(RAAQIM.handle);
      const shipped = image.replace(SITE.url, '');
      expect(existsSync(join(DIST, shipped))).toBe(true);
      expect(pngSize(shipped)).toEqual([
        Number(metaOf(page, 'property', 'og:image:width')),
        Number(metaOf(page, 'property', 'og:image:height')),
      ]);
      if (metaOf(page, 'name', 'robots') === 'noindex') continue;
      const canonical = page.match(/<link rel="canonical" href="([^"]+)"/u)![1];
      const webPage = graphOf(page).find((node) => node['@id'] === canonical)!;
      expect(webPage['name']).toBe(title);
      expect(webPage['description']).toBe(description);
      expect((webPage['primaryImageOfPage'] as { url: string }).url).toBe(image);
    }
  });

  it('lists in the sitemap every page that is its own canonical page, and no other', () => {
    const indexed = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('index.html'))
      .map((file) => `${SITE.url}/${file.replace(/index\.html$/u, '')}`)
      .filter((url) =>
        readFileSync(join(DIST, url.slice(SITE.url.length), 'index.html'), 'utf8').includes(
          `<link rel="canonical" href="${url}"`
        )
      )
      .toSorted();
    const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(([, loc]) => loc!).toSorted();
    expect(listed).toEqual(indexed);
  });

  it('declares a raster favicon and a touch icon, and ships every icon it declares', () => {
    const v = `\\?v=${ICON_VERSION}`;
    expect(html).toMatch(new RegExp(`<link rel="icon" href="/favicon\\.ico${v}" sizes="any"`, 'u'));
    expect(html).toMatch(
      new RegExp(`<link rel="icon" href="/favicon\\.svg${v}" type="image/svg\\+xml"`, 'u')
    );
    expect(html).toMatch(
      new RegExp(
        `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32\\.png${v}"`,
        'u'
      )
    );
    expect(html).toMatch(
      new RegExp(
        `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon\\.png${v}"`,
        'u'
      )
    );
    expect(html).toMatch(new RegExp(`<link rel="manifest" href="/site\\.webmanifest${v}"`, 'u'));
    expect(html).toMatch(/<meta name="apple-mobile-web-app-title" content="وِردي"/u);
    for (const icon of [
      'favicon.ico',
      'favicon.svg',
      'favicon-32x32.png',
      'apple-touch-icon.png',
    ]) {
      expect(existsSync(join(DIST, icon))).toBe(true);
    }
  });

  it('names each icon by the mark it draws, so no cache keeps an old one', () => {
    expect(readFileSync(join(DIST, 'favicon.svg'), 'utf8')).toBe(markSvg());
    expect(ICON_VERSION).toMatch(/^[0-9a-f]{8}$/u);
  });

  it('packs favicon.ico at the sizes search engines downscale from', () => {
    const ico = readFileSync(join(DIST, 'favicon.ico'));
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(Array.from({ length: count }, (_, i) => ico.readUInt8(6 + i * 16))).toEqual([
      16, 32, 48,
    ]);
  });

  it('keeps the touch icon opaque so iOS does not composite it on black', () => {
    const png = readFileSync(join(DIST, 'apple-touch-icon.png'));
    expect(png.readUInt8(25)).toBe(2);
  });

  it('draws the header mark from the same petals as the favicon', () => {
    const svg = readFileSync(join(DIST, 'favicon.svg'), 'utf8');
    const mark = html.match(/<svg class="mark"[\s\S]*?<\/svg>/u)![0];
    expect(petals(mark)).toEqual(petals(svg));
    expect(petals(svg)).toHaveLength(12);
    expect(new Set(fills(mark))).toEqual(new Set([PALETTE.petal, PALETTE.disc]));
    expect(new Set(fills(svg))).toEqual(new Set([PALETTE.petal, PALETTE.disc]));
  });

  it('paints the mobile toolbar with the same paper the page uses, in both schemes', () => {
    expect(html).toMatch(
      /<meta name="theme-color" media="\(prefers-color-scheme: dark\)" content="#060f13" data-paper="dark"/u
    );
    expect(html).toMatch(/<meta name="theme-color" content="#d6d6cd" data-paper="light"/u);
    const source = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');
    expect(source).toContain('--color-paper: #d6d6cd');
    expect(source).toContain('--color-paper: #060f13');
  });

  it('describes each page to search engines with structured data that matches the head', () => {
    for (const page of [html, ...Object.values(pages)]) {
      const block = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/u);
      const graph = JSON.parse(block![1]!)['@graph'];
      const website = graph.find((node: { '@type': string }) => node['@type'] === 'WebSite');
      const canonical = page.match(/<link rel="canonical" href="([^"]+)"/u)![1];
      const webpage = graph.find((node: { '@id': string }) => node['@id'] === canonical);
      expect(website.name).toBe('وِردي');
      expect(website.inLanguage).toBe('ar');
      expect(webpage.url).toBe(canonical);
      expect(webpage.name).toBe(page.match(/<title>([^<]+)<\/title>/u)![1]);
      expect(webpage.primaryImageOfPage.url).toBe(metaOf(page, 'property', 'og:image'));
    }
  });

  it('gives each occasion page a breadcrumb from the home page, and the home page none', () => {
    expect(graphOf(html).some((node) => node['@type'] === 'BreadcrumbList')).toBe(false);
    for (const { id, path, title } of OCCASIONS) {
      expect(
        graphOf(pages[id]!).find((node) => node['@id'] === `https://wirdy.site${path}`)
      ).toMatchObject({ '@type': 'CollectionPage' });
      const crumbs = graphOf(pages[id]!).find((node) => node['@type'] === 'BreadcrumbList')!;
      expect(crumbs['itemListElement']).toEqual([
        { '@type': 'ListItem', position: 1, name: 'وِردي', item: 'https://wirdy.site/' },
        { '@type': 'ListItem', position: 2, name: title, item: `https://wirdy.site${path}` },
      ]);
    }
  });

  it('ships a manifest whose name and icons agree with the rest of the head', () => {
    expect(html).toMatch(/<link rel="manifest" href="\/site\.webmanifest\?v=[0-9a-f]{8}"/u);
    const manifest = JSON.parse(readFileSync(join(DIST, 'site.webmanifest'), 'utf8'));
    expect(manifest.short_name).toBe(
      html.match(/<meta property="og:site_name" content="([^"]+)"/u)![1]
    );
    expect(manifest.dir).toBe('rtl');
    expect(manifest.theme_color).toBe('#d6d6cd');
    for (const icon of manifest.icons) {
      const [file, version] = icon.src.split('?v=');
      expect(existsSync(join(DIST, file))).toBe(true);
      expect(version).toBe(ICON_VERSION);
    }
    expect(manifest.icons.some((icon: { purpose: string }) => icon.purpose === 'maskable')).toBe(
      true
    );
  });

  it('gives the installed app a stable id and a shortcut to each occasion', () => {
    const manifest = JSON.parse(readFileSync(join(DIST, 'site.webmanifest'), 'utf8'));
    expect(manifest.id).toBe('/');
    expect(manifest.shortcuts).toEqual(
      OCCASIONS.map(({ path, title }) => ({ name: title, url: path }))
    );
  });

  it('ships a sitemap listing the home, every section page, every dhikr, and every hadith', () => {
    const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap).toContain('<loc>https://wirdy.site/</loc>');
    for (const path of sectionPages) {
      expect(sitemap).toContain(`<loc>https://wirdy.site/${path}/</loc>`);
    }
    for (const id of guidePages) {
      expect(sitemap).toContain(`<loc>https://wirdy.site/${id}/</loc>`);
    }
    expect(sitemap).not.toContain('ma-lam-yathbut');
    for (const path of hadiths) {
      expect(sitemap).toContain(`<loc>https://wirdy.site/${path}/</loc>`);
    }
    expect(sitemap.match(/<loc>/gu)).toHaveLength(
      OCCASION_IDS.length + 1 + guidePages.length + headlines.size + hadiths.length
    );
  });

  it('dates each page in the sitemap by the last change to its content, the home page by the newest', () => {
    const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    const urls = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/gu)].map(([, url]) => url!);
    const dates = urls.map((url) => url.match(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/u)?.[1]);
    expect(dates.every((date) => date !== undefined)).toBe(true);
    const home = dates[urls.findIndex((url) => url.includes('<loc>https://wirdy.site/</loc>'))]!;
    expect(dates.every((date) => date! <= home)).toBe(true);
  });

  it('ships an llms.txt that links every section and Raaqim, and robots.txt points to it', () => {
    const llms = readFileSync(join(DIST, 'llms.txt'), 'utf8');
    expect(llms.startsWith(`# Wirdy (${SITE.name})\n\n> `)).toBe(true);
    for (const { path, heading } of OCCASIONS) {
      expect(llms).toContain(`- [${heading}](https://wirdy.site${path}): `);
    }
    for (const guide of GUIDE_IDS) {
      const { heading, path } = GUIDES[guide];
      expect(llms).toContain(`- [${heading}](https://wirdy.site${path}): `);
    }
    expect(llms).toContain(`(${RAAQIM.url})`);
    expect(llms).toContain(`(${RAAQIM.url}/llms.txt)`);
    expect(llms).toContain(`(${SITE.repo})`);
    expect(readFileSync(join(DIST, 'robots.txt'), 'utf8')).toContain(
      '# LLMs: https://wirdy.site/llms.txt'
    );
  });

  it('ends no metadata with a full stop: titles, descriptions, sharing text, JSON-LD, the manifest, and llms.txt', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    const found = files.flatMap((file) => {
      const page = readFileSync(join(DIST, file), 'utf8');
      const title = page.match(/<title>([^<]*)<\/title>/u)?.[1] ?? '';
      const metas = [
        ...page.matchAll(
          /<meta (?:name|property)="(?:description|og:[^"]+|twitter:[^"]+)" content="([^"]*)"/gu
        ),
      ].map(([, content]) => content!);
      const graph = [
        ...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu),
      ].flatMap(([, json]) => stringsOf(JSON.parse(json!)));
      return [title, ...metas, ...graph]
        .map((text) => unescaped(text))
        .filter((text) => stopped(text))
        .map((text) => `${file}: ${text}`);
    });
    expect(found).toEqual([]);
    const manifest: unknown = JSON.parse(readFileSync(join(DIST, 'site.webmanifest'), 'utf8'));
    expect(stringsOf(manifest).filter((text) => stopped(text))).toEqual([]);
    const llms = readFileSync(join(DIST, 'llms.txt'), 'utf8').split('\n');
    expect(llms.filter((line) => stopped(line))).toEqual([]);
  });

  it('writes the words of the interface with no tashkil, but the name وِردي', () => {
    const marked = /[\u064B-\u0652\u0670]/u;
    const sections = [...sectionPages, ...guidePages].map((path) => own(path));
    const found = [html, notFound, ...sections].flatMap((page) =>
      page
        .replace(/<head>[\s\S]*?<\/head>/u, '')
        .replaceAll(/<script[\s\S]*?<\/script>/gu, '')
        .replaceAll(/<div class="entry__main">[\s\S]*?(?=<details class="entry__more">)/gu, '')
        .replaceAll(/<dd class="entry__words[^"]*">[\s\S]*?<\/dd>/gu, '')
        .replaceAll(/<span class="takhrij__text">[\s\S]*?<\/span>/gu, '')
        .replaceAll(/<[^>]*>/gu, '\n')
        .replaceAll(SITE.name, '')
        .split('\n')
        .map((text) => text.trim())
        .filter((text) => marked.test(text))
    );
    expect(found).toEqual([]);
  });

  it('puts no middle dot next to a number on any page, where it reads as a zero', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    const found = files.flatMap((file) =>
      [
        ...readFileSync(join(DIST, file), 'utf8').matchAll(
          /[^<>]{0,20}(?:·\s*[0-9٠-٩]|[0-9٠-٩]\s*·)[^<>]{0,20}/gu
        ),
      ].map(([text]) => `${file}: ${text}`)
    );
    expect(found).toEqual([]);
  });

  it('leads from each dhikr to the previous and the next in its occasion', () => {
    const list = contentFiles
      .filter((f) => f.startsWith('ind-al-nawm/'))
      .toSorted()
      .map((f) => `/${pageOf(f).path}/`);
    for (const [index, path] of list.entries()) {
      const page = readFileSync(join(DIST, path, 'index.html'), 'utf8');
      const links = [
        ...page.match(/<nav class="neighbours"[\s\S]*?<\/nav>/u)![0].matchAll(/href="([^"]+)"/gu),
      ];
      expect(links.map((link) => link[1])).toEqual(
        [list[index - 1], list[index + 1]].filter(Boolean)
      );
    }
  });

  it('gives each dhikr a page with its own card, a link to its section, and a way to its place', () => {
    const places = contentFiles.map((f) => pageOf(f));
    expect(places).toHaveLength(expected);
    const images = new Set<string>();
    for (const { occasion, name, path: slug } of places) {
      const page = readFileSync(join(DIST, slug, 'index.html'), 'utf8');
      const image = metaOf(page, 'property', 'og:image')!;
      images.add(image);
      expect(existsSync(join(DIST, new URL(image).pathname))).toBe(true);
      expect(pngSize(new URL(image).pathname)).toEqual([2400, 1260]);
      expect(metaOf(page, 'property', 'og:image:width')).toBe('2400');
      expect(metaOf(page, 'property', 'og:image:height')).toBe('1260');
      const canonical = page.match(/<link rel="canonical" href="([^"]+)"/u)![1]!;
      const first = readFileSync(join(DIST, new URL(canonical).pathname, 'index.html'), 'utf8');
      expect(metaOf(page, 'property', 'og:url')).toBe(`https://wirdy.site/${slug}/`);
      expect(first.match(/<title>([^<]+)<\/title>/u)![1]).toBe(
        page.match(/<title>([^<]+)<\/title>/u)![1]
      );
      expect(page.match(/<h1[ >]/gu)).toHaveLength(1);
      expect(page).toContain(`href="/${slug.split('/')[0]}/#${name}"`);
      expectPartOf(page, `https://wirdy.site/${slug.split('/')[0]}/`);
      expect(page).not.toContain('class="crumbs"');
      expect(page.match(/data-share-title=/gu)).toHaveLength(1);
      expect(page.match(/ data-copy=/gu)).toHaveLength(1);
      expect(page.match(/ data-status/gu)).toHaveLength(1);
      expect(page).toMatch(
        /<a href="\/og\/[^"]+" data-hover="fill" download="wirdy-[^"]+" class="button [^"]*">/u
      );
      expect(pages[occasion]).toMatch(
        new RegExp(`<a href="/${slug}/" data-hover="line" aria-label="صفحة الذكر: `, 'u')
      );
      expect(pages[occasion]).toContain(`id="${name}"`);
    }
    expect(images.size).toBe(expected);
  });

  it.each(GUIDE_IDS)(
    'gives each hadith of %s a page tied to its guide, its place, and its neighbours',
    (guide) => {
      const base = GUIDES[guide].path;
      const list = own(base.slice(1, -1));
      const slugs = hadithsOf(guide);
      for (const [index, slug] of slugs.entries()) {
        const path = `${base}${slug}/`;
        const page = own(path);
        expect(page).toContain(`<link rel="canonical" href="https://wirdy.site${path}">`);
        expect(page.match(/<h1[ >]/gu)).toHaveLength(1);
        expect(page.match(/<li class="entry entry--single[ "]/gu)).toHaveLength(1);
        expect(page).toContain(`href="${base}#${slug}"`);
        expectPartOf(page, `https://wirdy.site${base}`);
        const links = [
          ...page.match(/<nav class="neighbours"[\s\S]*?<\/nav>/u)![0].matchAll(/href="([^"]+)"/gu),
        ].map((link) => link[1]);
        expect(links).toEqual(
          [slugs[index - 1], slugs[index + 1]].filter(Boolean).map((other) => `${base}${other!}/`)
        );
        expect(list).toContain(`<a href="${path}" data-hover="line" aria-label="صفحة الحديث: `);
      }
    }
  );

  it('leads from the top of every page past the bar to its content', () => {
    const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    for (const file of files) {
      const page = readFileSync(join(DIST, file), 'utf8');
      const body = page.slice(page.indexOf('<body'));
      expect(body.search(/<a class="skip-link[^"]*" href="#main">/u)).toBe(body.indexOf('<a '));
      expect(page.match(/<main [^>]*id="main"/gu)).toHaveLength(1);
    }
  });

  it('marks the way back from a dhikr or a hadith as the trail of the page', () => {
    for (const path of ['ind-al-nawm/ayat-al-kursi', hadiths[0]!]) {
      expect(own(path)).toMatch(
        /<nav class="banner__kicker[^"]*" aria-label="مسار الصفحة">\s*<a class="banner__up"/u
      );
    }
  });

  it('shows the context of a dhikr under its name, and in parentheses in plain text', () => {
    const page = own('athna-al-salah/allahumma-inni-audhu-biridak-fi-al-sujud');
    const full = 'اللهم إني أعوذ برضاك (في السجود)';
    expect(page).toMatch(
      /<h1 class="banner__title[^"]*">\s*اللهم إني أعوذ برضاك\s*<\/h1>\s*<p class="banner__lede[^"]*">في السجود/u
    );
    expect(page).toContain(`data-share-title="${full}"`);
    expect(pages['athna-al-salah']).toContain(`aria-label="نسخ: ${full}"`);
    expect(pages['athna-al-salah']).toContain(`aria-label="صفحة الذكر: ${full}"`);
    expect(pages['athna-al-salah']).toContain(`<h3 class="visually-hidden">${full}</h3>`);
    expect(own('athna-al-salah/allahumma-ighfir-li-dhanbi-kullah')).toMatch(
      /<a class="neighbours__link[^"]*"[^>]*>[\s\S]*?[^ >] <span class="text text--body text--muted">في السجود<\/span>/u
    );
  });

  it('rings the words of each text control, not its touch box', () => {
    const built = [
      '',
      'al-sabah-wa-al-masa',
      'al-sabah-wa-al-masa/ayat-al-kursi',
      'sunan-al-jumuah',
      ...hadiths.slice(0, 1),
    ]
      .map((path) => own(path))
      .join('\n');
    const controls = built.match(/data-hover="line"[^>]*>/gu) ?? [];
    const ringed = built.match(/data-hover="line"[^>]*>\s*<span data-ring>/gu) ?? [];
    expect(controls.length).toBeGreaterThan(0);
    expect(ringed.length).toBe(controls.length);
  });

  it('puts the group under the name when the card already says the moment', () => {
    expect(own('al-sabah-wa-al-masa/audhu-bi-kalimat-allah-al-tammat')).toMatch(
      /<h1 class="banner__title[^"]*">\s*أعوذ بكلمات الله التامات\s*<\/h1>\s*<p class="banner__lede[^"]*">الحفظ<\/p>/u
    );
    expect(own('al-sabah-wa-al-masa/ayat-al-kursi')).toMatch(
      /<h1 class="banner__title[^"]*">\s*آية الكرسي\s*<\/h1>\s*<p class="banner__lede[^"]*">الحفظ<\/p>/u
    );
  });

  it('copies each dhikr as it shows, with its takhrij last', () => {
    for (const id of OCCASION_IDS) {
      const cards = pages[id]!.match(/<li class="entry[ "][\s\S]*?<\/li>/gu)!;
      expect(cards).toHaveLength(shownOn(id));
      for (const card of cards) {
        const copied = unescaped(card.match(/ data-copy="([^"]*)"/u)![1]!);
        const takhrij = card.match(
          /<a class="takhrij"[^>]*><span data-ring><span class="takhrij__text">([^<]*)<\/span>/u
        )![1]!;
        expect(copied.split('\n').at(-1)).toBe(unescaped(takhrij));
        const shown = card
          .match(
            /<div class="entry__text[^"]*">([\s\S]*?)<\/div>\s*<\/div>\s*<details class="entry__more">/u
          )![1]!
          .replaceAll(/<details class="surah__rest">[\s\S]*?<\/details>/gu, '')
          .replaceAll(/<span class="badge[\s\S]*?<\/span>\s*<\/span>/gu, ' ')
          .replaceAll(/<span class="variant-text variant-text--masaa">[^<]*<\/span>/gu, '')
          .replaceAll(/<(div|span) class="surah[^"]*"[^>]*>/gu, ' ');
        const words = copied
          .split('\n\n')
          .slice(0, -1)
          .join(' ')
          .replaceAll(/ \((?:[٠-٩]+ مر(?:ة|ات)|مرتان|مرة واحدة)\)$/gmu, '');
        expect(plain(words)).toBe(plain(unescaped(shown.replaceAll(/<[^>]+>/gu, ''))));
      }
    }
  });

  it('carries the evening form to copy where a dhikr has one, and nowhere else', () => {
    const forms = contentFiles.filter((f) => readFileSync(join(ADHKAR, f), 'utf8').includes('{{'));
    expect(all.match(/ data-copy-masaa="/gu)).toHaveLength(forms.length);
  });

  it('draws no card with the red outline of a text that does not fit', () => {
    const cards = readdirSync(join(DIST, 'og'), { recursive: true, encoding: 'utf8' }).filter((f) =>
      f.endsWith('.png')
    );
    expect(cards).toHaveLength(expected + hadiths.length);
    expect(cards.filter((f) => cornerOf(join(DIST, 'og', f)).join() === '255,0,0')).toEqual([]);
  });

  it('marks the shared dhikr without script, clear of the bar', () => {
    expect(css).toMatch(/\.entry:target[^{]*\{[^}]*outline:/u);
    expect(css).toMatch(
      /html\{[^}]*scroll-padding-top:calc\(env\(safe-area-inset-top\) \+ var\(--size-bar\)/u
    );
  });

  it('leaves out a change frequency that search engines ignore', () => {
    expect(readFileSync(join(DIST, 'sitemap.xml'), 'utf8')).not.toContain('<changefreq>');
  });

  it('ships a 404 page that search engines skip and that leads to every occasion', () => {
    expect(notFound).toContain('lang="ar"');
    expect(notFound).toContain('<title>الصفحة غير موجودة | وِردي</title>');
    expect(notFound).toContain('<meta name="robots" content="noindex">');
    expect(notFound).not.toContain('rel="canonical"');
    expect(notFound).not.toContain('application/ld+json');
    expect(notFound.match(/<h1[ >]/gu)).toHaveLength(1);
    expect(notFound).toMatch(
      /<h1 class="hero[^"]*">\s*<span class="hero__words">\s*لم نجد هذه الصفحة،\s+<span class="[^"]*text--faint">\s*اختر قسما، أو ابحث عن الذكر\s*<\/span>/u
    );
    expect(notFound).not.toContain('class="banner');
    expect(notFound).not.toContain('og:url');
    for (const path of sectionPages) {
      expect(notFound).toMatch(cardTo(`/${path}/`));
    }
    for (const page of [html, ...Object.values(pages)]) {
      expect(page).not.toContain('name="robots"');
    }
  });

  it('ships an offline page that search engines skip and that leads to every kept section', () => {
    const offline = readFileSync(join(DIST, 'bila-ittisal', 'index.html'), 'utf8');
    expect(offline).toContain('<title>لا اتصال | وِردي</title>');
    expect(offline).toContain('<meta name="robots" content="noindex">');
    expect(offline).not.toContain('rel="canonical"');
    expect(offline).not.toContain('og:url');
    expect(offline).toMatch(
      /<h1 class="hero[^"]*">\s*<span class="hero__words">\s*هذه الصفحة ليست على جهازك،\s+<span class="[^"]*text--faint">\s*/u
    );
    for (const path of sectionPages) {
      expect(offline).toMatch(cardTo(`/${path}/`));
    }
    expect(readFileSync(join(DIST, 'sitemap.xml'), 'utf8')).not.toContain('bila-ittisal');
  });

  it('keeps what is named by its content for a year, and asks for a page again on each visit', () => {
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    for (const path of ['/_astro/*', '/og/*', '/posters/*']) {
      expect(headers).toContain(`${path}\n  Cache-Control: public, max-age=31536000, immutable\n`);
    }
    expect(headers.match(/^\/\*\n((?:  .*\n)+)/u)![1]).not.toContain('Cache-Control');
    for (const file of readdirSync(join(DIST, '_astro'))) {
      expect(file).toMatch(/\.[A-Za-z0-9_-]{8}\.(css|woff2|ttf|js)$/u);
    }
  });

  it('preloads the faces a page uses, and no others', () => {
    const ui = [400, 500, 700].map((weight) => `ibm-plex-sans-arabic-arabic-${weight}`);
    const naskh = 'kfgqpc-naskh-regular';
    const quran = 'kfgqpc-hafs';
    expect(facesOf(html)).toEqual([...ui, naskh]);
    expect(facesOf(notFound)).toEqual(ui);
    expect(facesOf(pages['al-hamm-wa-al-ghadab']!)).toEqual([...ui, naskh]);
    expect(facesOf(pages['ind-al-nawm']!)).toEqual([...ui, naskh, quran]);
    expect(facesOf(own('ind-al-nawm/ayat-al-kursi'))).toEqual([...ui, naskh, quran]);
    expect(facesOf(own('al-hamm-wa-al-ghadab/dua-al-karb'))).toEqual([...ui, naskh]);
  });

  it('keeps short and long pages the same width where a scroll bar takes space', () => {
    expect(css).toContain('scrollbar-gutter:stable');
  });

  it('asks browsers to keep to HTTPS for a year', () => {
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    expect(headers).toMatch(/^\/\*\n  Strict-Transport-Security: max-age=31536000\n/u);
  });

  it('credits Tanzil under every قرآن entry', () => {
    const entries =
      Object.values(pages)
        .join('')
        .match(/<li class="entry[^"]*entry--quran[\s\S]*?<\/li>/gu) ?? [];
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) expect(entry).toContain('href="https://tanzil.net/"');
  });

  it('ships a robots.txt that opens the site and points at the sitemap', () => {
    const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain('Sitemap: https://wirdy.site/sitemap.xml');
  });

  it('describes itself in Arabic for the card', () => {
    expect(html).toMatch(/<meta property="og:type" content="website"/u);
    expect(html).toMatch(/<meta property="og:locale" content="ar_AR"/u);
    expect(html).toMatch(/<meta property="og:title" content="أذكار اليوم والليلة \| وِردي"/u);
    expect(html).toMatch(/<meta property="og:description" content="أذكار الصباح والمساء/u);
  });

  it('asks for the large twitter card so the image is not cropped to a thumb', () => {
    expect(html).toMatch(/<meta name="twitter:card" content="summary_large_image"/u);
    expect(metaOf(html, 'name', 'twitter:image')).toBe(`https://wirdy.site/${homeCardFile()}`);
    expect(metaOf(html, 'name', 'twitter:site')).toBe('@raaqimorg');
  });

  it('brackets every قرآن card and keeps a face that can draw the brackets', () => {
    const quran = contentFiles.filter((f) =>
      readFileSync(join(ADHKAR, f), 'utf8').includes('quran: true')
    ).length;
    expect(all.match(/class="surah"/gu)?.length).toBeGreaterThanOrEqual(quran);
    expect(css).toMatch(/\.surah::?before\{[^}]*content:"﴿"/u);
    expect(css).toMatch(/\.surah::?after[,{][^}]*content:"﴾"/u);
    expect(css).toMatch(/\.surah__ayat::?after[^{]*\{[^}]*content:"﴾"/u);
    expect(css).toMatch(/\.surah--fold::?after\{content:none/u);
    expect(css).toMatch(/\.surah__ayah-end::?before\{[^}]*content:attr\(data-ayah\)/u);
    expect(all.match(/class="surah__ayah-end" data-ayah="۝[٠-٩]+"/gu)?.length).toBeGreaterThan(0);
    expect(all).not.toMatch(/class="surah__ayah-end"(?! data-ayah="۝[٠-٩]+")/u);
    expect(css).not.toContain('۞');
    expect(css).toMatch(/--font-quran:\s*"KFGQPC Naskh"/u);
    expect(css).toMatch(/--font-ayah-end:\s*"KFGQPC Hafs"/u);
  });

  it('shows the first آية of each of المعوذات, and no more', () => {
    for (const id of ['al-sabah-wa-al-masa', 'bad-al-salah', 'ind-al-nawm']) {
      const cards =
        pages[id]!.match(/<div class="entry__text[^"]*">[\s\S]*?<div class="entry__side">/gu) ?? [];
      const card = cards.find((c) => c.includes('ٱلْفَلَقِ'))!;
      expect(card).toBeDefined();
      expect(card.match(/class="surah"/gu)).toHaveLength(3);
      expect(card.match(/class="surah__ayah-end" data-ayah="۝١"/gu)).toHaveLength(3);
      expect(card).not.toContain('data-ayah="۝٢"');
      expect(card).not.toContain('ٱلْوَسْوَاسِ');
    }
  });

  it('holds every آية of a folded سورة, in order, behind one button for each سورة', () => {
    const folded = contentFiles.filter((f) =>
      readFileSync(join(ADHKAR, f), 'utf8').includes('ayat: "fold"')
    );
    expect(folded.toSorted()).toEqual([
      'ind-al-istiqaz/04-khawatim-al-imran.md',
      'ind-al-nawm/01-surata-al-isra-wa-al-zumar.md',
      'ind-al-nawm/02-surata-al-sajdah-wa-al-mulk.md',
    ]);
    for (const file of folded) {
      const [occasion, name] = file
        .replace(/\.md$/u, '')
        .replace(/\/\d+-/u, '/')
        .split('/');
      const suwar = readFileSync(join(ADHKAR, file), 'utf8')
        .split('---')[2]!
        .trim()
        .split(/\n\s*\n/u)
        .map((surah) => surah.split('\n').map((ayah) => ayah.trim()));
      const card = pages[occasion!]!.match(
        new RegExp(`<li class="entry[^"]*" id="${name}">[\\s\\S]*?</li>`, 'u')
      )![0];
      for (const page of [card, own(pageOf(file).path)]) {
        expect(page.match(/<details class="surah__rest">/gu)).toHaveLength(suwar.length);
        expect(page.match(/<summary class="surah__more[^"]*" data-hover="fill">/gu)).toHaveLength(
          suwar.length
        );
        let at = 0;
        for (const ayah of suwar.flat()) {
          const next = page.indexOf(ayah, at);
          expect(next).toBeGreaterThan(at);
          at = next + ayah.length;
        }
      }
    }
    expect(css).not.toMatch(/\.surah__more\{[^}]*position:sticky/u);
  });

  it('keeps آية الكرسي whole', () => {
    const file = readFileSync(join(ADHKAR, 'ind-al-nawm/04-ayat-al-kursi.md'), 'utf8').trim();
    const ending = file.slice(file.lastIndexOf(' ', file.length - 12) + 1);
    expect(pages['ind-al-nawm']).toContain(ending);
  });

  it('opens no سورة with the بسملة', () => {
    const suwar = all.match(/<div class="surah[^"]*">([\s\S]*?)<\/div>/gu) ?? [];
    expect(suwar.length).toBeGreaterThan(0);
    expect(suwar.filter((s) => s.includes('بِسْمِ'))).toEqual([]);
  });

  it('ships every face from this origin, once', () => {
    const fonts = readdirSync(join(DIST, '_astro')).filter((f) => /\.(woff2|ttf)$/u.test(f));
    expect(fonts).toHaveLength(6);
    expect(fonts.filter((f) => /^ibm-plex-sans-arabic-arabic-.*\.woff2$/u.test(f))).toHaveLength(3);
    expect(
      fonts.filter((f) => /^kfgqpc-(naskh-regular|naskh-bold|hafs)\..*\.ttf$/u.test(f))
    ).toHaveLength(3);
    expect(fonts.filter((f) => f.startsWith('amiri'))).toEqual([]);
  });

  it('styles every class that a page uses, and uses every class that it styles', () => {
    const shipped = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.html'))
      .map((file) => readFileSync(join(DIST, file), 'utf8'))
      .join('');
    const scripts = readdirSync(join(DIST, '_astro'))
      .filter((file) => file.endsWith('.js'))
      .map((file) => readFileSync(join(DIST, '_astro', file), 'utf8'))
      .join('');
    const used = new Set([
      ...[...shipped.matchAll(/class="([^"]*)"/gu)].flatMap(([, names]) => names!.split(' ')),
      ...[...scripts.matchAll(/classList\.(?:add|toggle)\(["'`]([\w-]+)["'`]/gu)].map(
        ([, name]) => name!
      ),
    ]);
    const rules = css.replaceAll(/"[^"]*"|url\([^)]*\)/gu, '');
    const styled = new Set([...rules.matchAll(/\.([a-z][\w-]*)/gu)].map(([, name]) => name!));
    const withParts = new Set([...styled].flatMap((name) => [name, name.split(/__|--/u)[0]!]));
    expect([...used].filter((name) => !withParts.has(name))).toEqual([]);
    expect([...styled].filter((name) => !used.has(name))).toEqual([]);
  });

  it('makes no third-party requests, on any page', () => {
    const shipped = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.html'))
      .map((file) => readFileSync(join(DIST, file), 'utf8'))
      .join('');
    const external =
      shipped.match(
        /(?:src|href)="https?:\/\/(?!(?:dorar\.net|sunnah\.com|shamela\.ws|usul\.ai|tanzil\.net|wirdy\.site|github\.com)[/"])[^"]+"/gu
      ) ?? [];
    expect(external).toEqual([]);
    expect(shipped.match(/<script[^>]* src="(?!\/_astro\/)[^"]*"/gu) ?? []).toEqual([]);
  });

  it('ships the screen badge on no page and in no file, since only the dev server shows it', () => {
    const shipped = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.(?:html|js|css)$/u.test(file))
      .filter((file) => readFileSync(join(DIST, file), 'utf8').includes('screen-badge'));
    expect(shipped).toEqual([]);
  });

  it('opens search over every page, from one index that holds every dhikr and hadith', () => {
    expect(existsSync(join(DIST, 'bahth'))).toBe(false);
    const indexes = new Set<string>();
    for (const page of [
      html,
      notFound,
      ...Object.values(pages),
      ...guidePages.map((id) => own(id)),
      own('ind-al-nawm/ayat-al-kursi'),
    ]) {
      expect(barOf(page)).toMatch(
        /<button type="button" aria-label="ابحث في الأذكار" data-search-open="true" class="button button--icon [^"]*bar__search">/u
      );
      expect(page).not.toContain('href="/bahth/"');
      expect(page.match(/<dialog class="search-sheet[^"]*"[^>]*>/gu)).toHaveLength(1);
      expect(page).toMatch(
        /<input class="search-field__input[^"]*" type="search"[^>]*enterkeyhint="search"/u
      );
      expect(page).not.toMatch(/<input[^>]* name=/u);
      indexes.add(page.match(/data-search-index="([^"]*)"/u)![1]!);
    }
    expect([...indexes]).toEqual(['/search/index.json']);
    const [index] = [...indexes];
    const rows: { href: string }[] = JSON.parse(readFileSync(join(DIST, index!), 'utf8'));
    expect(rows).toHaveLength(expected + hadiths.length);
    const hrefs = rows.map(({ href }) => href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) {
      const [path, id] = href.split('#');
      expect(own(path!.slice(1, -1))).toContain(`id="${id}"`);
    }
    for (const file of contentFiles) {
      expect(hrefs).toContain(`/${pageOf(file).path.replace('/', '/#')}`);
    }
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    expect(headers).toContain('/search/index.json\n  Cache-Control: no-cache\n');
    expect(headers).not.toContain('/search/*');
    expect(
      own('ind-al-nawm').match(/<dialog class="search-sheet search-sheet--stage[ "]/gu)
    ).toHaveLength(1);
  });
  it('keeps the home page, its sections, the offline page, and search on the device, and each other page once opened', () => {
    const worker = readFileSync(join(DIST, 'service-worker.js'), 'utf8');
    const manifest = JSON.parse(worker.match(/^self\.MANIFEST = (.*);\n/u)![1]!);
    const sections = [...html.matchAll(/<a class="occasion-card [^"]*" href="(\/[^"]*)"/gu)].map(
      ([, href]) => href
    );
    expect(sections).toHaveLength(OCCASION_IDS.length + guidePages.length);
    const bundle = readdirSync(join(DIST, '_astro'))
      .map((file) => `/_astro/${file}`)
      .toSorted();
    expect(manifest.files).toEqual(bundle);
    expect(manifest.index).toBe('/search/index.json');
    expect(manifest.offline).toBe('/bila-ittisal/');
    expect(manifest.prefetch).toEqual([
      '/',
      ...sections,
      '/bila-ittisal/',
      '/search/index.json',
      ...bundle,
    ]);
    expect(manifest.hashes).toMatch(/^\/offline\/[0-9a-f]{16}\.json$/u);
    expect(readdirSync(join(DIST, 'offline'))).toEqual([manifest.hashes.slice('/offline/'.length)]);
    const hashes = JSON.parse(readFileSync(join(DIST, manifest.hashes), 'utf8'));
    const shipped = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('index.html')
    );
    expect(Object.keys(hashes)).toHaveLength(shipped.length + 1);
    for (const file of [...shipped, 'search/index.json']) {
      const path = file.endsWith('index.html')
        ? `/${file.slice(0, -'index.html'.length)}`
        : `/${file}`;
      const bytes = readFileSync(join(DIST, file));
      expect(hashes[path]).toBe(createHash('sha256').update(bytes).digest('hex').slice(0, 16));
    }
    expect(hashes).not.toHaveProperty('/404.html');
  });

  it('registers the worker on every page once it loads, and asks for it again on each visit', () => {
    const shipped = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter((file) =>
      file.endsWith('.html')
    );
    for (const file of shipped) {
      expect(readFileSync(join(DIST, file), 'utf8')).toContain(
        "navigator.serviceWorker.register('/service-worker.js')"
      );
    }
    const headers = readFileSync(join(DIST, '_headers'), 'utf8');
    expect(headers).toContain('/service-worker.js\n  Cache-Control: no-cache\n');
    expect(headers).toContain('/offline/*\n  Cache-Control: public, max-age=31536000, immutable');
  });
});
