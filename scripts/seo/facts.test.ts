import { describe, expect, test } from 'bun:test';
import { Option } from 'effect';
import { factsOf, pathOf, reportOf, sitemapPaths } from './facts.ts';

const SECTIONS = [{ path: '/nawm/', names: ['عند النوم', 'أذكار النوم'] }];

const page = ({
  path,
  title,
  description = 'وصف',
  canonical = path,
  crumbs = [],
  links = [],
  head = '',
}: {
  readonly path: string;
  readonly title: string;
  readonly description?: string;
  readonly canonical?: string;
  readonly crumbs?: ReadonlyArray<string>;
  readonly links?: ReadonlyArray<string>;
  readonly head?: string;
}) => {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: title },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((name, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name,
        })),
      },
    ],
  };
  return [
    `<html><head><title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="https://wirdy.site${canonical}">`,
    head,
    `<script type="application/ld+json">${JSON.stringify(graph)}</script></head>`,
    `<body><h1>${title}</h1>`,
    links.map((href) => `<a class="x" href="${href}">x</a>`).join(''),
    '</body></html>',
  ].join('');
};

describe('pathOf', () => {
  test('reads a built file as the address it is served at', () => {
    expect(pathOf('index.html')).toBe('/');
    expect(pathOf('nawm/ayat-al-kursi/index.html')).toBe('/nawm/ayat-al-kursi/');
  });
});

describe('factsOf', () => {
  test('reads the face a search engine sees, and the links a reader follows', () => {
    const html = page({
      path: '/nawm/ayat-al-kursi/',
      title: 'آية الكرسي | وِردي',
      description: '«اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ» &amp; تخريج',
      crumbs: ['وِردي', 'أذكار النوم', 'آية الكرسي'],
      links: ['/', '/nawm/', '/nawm/ayat-al-kursi/', '/nawm/#al-hifz'],
    });
    const facts = factsOf('/nawm/ayat-al-kursi/', html);
    expect(facts.title).toBe('آية الكرسي | وِردي');
    expect(facts.description).toBe('«اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ» & تخريج');
    expect(facts.canonical).toEqual(Option.some('/nawm/ayat-al-kursi/'));
    expect(facts.noindex).toBe(false);
    expect(facts.headings).toBe(1);
    expect(facts.crumbs).toEqual(['وِردي', 'أذكار النوم', 'آية الكرسي']);
    expect(facts.links).toEqual(['/', '/nawm/']);
  });

  test('sees a page that asks not to be indexed', () => {
    const html = page({ path: '/x/', title: 'x', head: '<meta name="robots" content="noindex">' });
    expect(factsOf('/x/', html).noindex).toBe(true);
  });
});

describe('sitemapPaths', () => {
  test('reads each address the sitemap lists', () => {
    const xml =
      '<urlset><url><loc>https://wirdy.site/</loc></url><url><loc>https://wirdy.site/nawm/</loc></url></urlset>';
    expect([...sitemapPaths(xml)]).toEqual(['/', '/nawm/']);
  });
});

describe('reportOf', () => {
  const home = factsOf(
    '/',
    page({ path: '/', title: 'وِردي', links: ['/nawm/', '/nawm/a/', '/nawm/b/'] })
  );
  const section = factsOf('/nawm/', page({ path: '/nawm/', title: 'أذكار النوم | وِردي' }));

  test('passes a dhikr whose face shows only its own words', () => {
    const entry = factsOf(
      '/nawm/a/',
      page({ path: '/nawm/a/', title: 'باسمك اللهم أموت وأحيا | وِردي' })
    );
    const report = reportOf([home, section, entry], new Set(['/', '/nawm/', '/nawm/a/']), SECTIONS);
    expect(report).toEqual({ indexed: 3, entries: 1, problems: [] });
  });

  test('names a dhikr whose title, description, or breadcrumb shows its section', () => {
    const entry = factsOf(
      '/nawm/a/',
      page({
        path: '/nawm/a/',
        title: 'أذكار النوم: باسمك اللهم | وِردي',
        description: 'من أذكار النوم',
        crumbs: ['وِردي', 'أذكار النوم', 'باسمك اللهم'],
      })
    );
    const report = reportOf([home, section, entry], new Set(['/', '/nawm/', '/nawm/a/']), SECTIONS);
    expect(report.problems).toEqual([
      '/nawm/a/ names its section «أذكار النوم» in its title',
      '/nawm/a/ names its section «أذكار النوم» in its description',
      '/nawm/a/ names its section «أذكار النوم» in a BreadcrumbList',
    ]);
  });

  test('names a repeated title, a borrowed canonical, a page with no link to it, and one never built', () => {
    const a = factsOf('/nawm/a/', page({ path: '/nawm/a/', title: 'سبحان الله | وِردي' }));
    const b = factsOf(
      '/nawm/b/',
      page({ path: '/nawm/b/', title: 'سبحان الله | وِردي', canonical: '/nawm/a/' })
    );
    const lonely = factsOf('/nawm/c/', page({ path: '/nawm/c/', title: 'الحمد لله | وِردي' }));
    const indexed = new Set(['/', '/nawm/', '/nawm/a/', '/nawm/b/', '/nawm/c/', '/nawm/d/']);
    expect(reportOf([home, section, a, b, lonely], indexed, SECTIONS).problems).toEqual([
      '/nawm/d/ is in the sitemap but was not built',
      '«سبحان الله | وِردي» is the title of /nawm/a/ /nawm/b/',
      '/nawm/b/ is not its own canonical',
      '/nawm/c/ has no link to it',
    ]);
  });
});
