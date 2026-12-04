import { Array, Option } from 'effect';

export type Facts = {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly canonical: Option.Option<string>;
  readonly noindex: boolean;
  readonly headings: number;
  readonly crumbs: ReadonlyArray<string>;
  readonly links: ReadonlyArray<string>;
};

export type Section = { readonly path: string; readonly names: ReadonlyArray<string> };

export type Report = {
  readonly indexed: number;
  readonly entries: number;
  readonly problems: ReadonlyArray<string>;
};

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

const first = (html: string, pattern: RegExp) =>
  Option.map(Option.fromNullishOr(pattern.exec(html)?.[1]), unescaped);

const nodesOf = (value: unknown): ReadonlyArray<unknown> => {
  if (Array.isArray(value)) return value;
  if (
    value !== null &&
    typeof value === 'object' &&
    '@graph' in value &&
    Array.isArray(value['@graph'])
  )
    return value['@graph'];
  return [value];
};

const crumbsIn = (node: unknown): ReadonlyArray<string> => {
  if (node === null || typeof node !== 'object') return [];
  if (!('@type' in node) || node['@type'] !== 'BreadcrumbList') return [];
  if (!('itemListElement' in node) || !Array.isArray(node.itemListElement)) return [];
  return node.itemListElement.flatMap((item: unknown) =>
    item !== null && typeof item === 'object' && 'name' in item && typeof item.name === 'string'
      ? [item.name]
      : []
  );
};

export const pathOf = (file: string): string => `/${file.replace(/index\.html$/u, '')}`;

export function factsOf(path: string, html: string): Facts {
  const graphs = [
    ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu),
  ].flatMap(([, json]): ReadonlyArray<unknown> => nodesOf(JSON.parse(json ?? 'null')));
  const body = html.replace(/^[\s\S]*?<\/head>/u, '');
  return {
    path,
    title: Option.getOrElse(first(html, /<title>([^<]*)<\/title>/u), () => ''),
    description: Option.getOrElse(
      first(html, /<meta name="description" content="([^"]*)"/u),
      () => ''
    ),
    canonical: first(html, /<link rel="canonical" href="https:\/\/wirdy\.site([^"]*)"/u),
    noindex: /<meta name="robots" content="[^"]*noindex/u.test(html),
    headings: [...body.matchAll(/<h1[\s>]/gu)].length,
    crumbs: graphs.flatMap((node) => crumbsIn(node)),
    links: Array.dedupe(
      [...body.matchAll(/<a [^>]*href="(\/[^"#?]*)/gu)]
        .map(([, href]) => href ?? '')
        .filter((href) => href !== '' && href !== path)
    ),
  };
}

export const sitemapPaths = (xml: string): ReadonlySet<string> =>
  new Set([...xml.matchAll(/<loc>https:\/\/wirdy\.site([^<]*)<\/loc>/gu)].map(([, p]) => p ?? ''));

const isEntry = (path: string) => /^\/[^/]+\/[^/]+\/$/u.test(path);

const sectionOf = (path: string, sections: ReadonlyArray<Section>) =>
  Array.findFirst(sections, (section) => path.startsWith(section.path));

const named = (text: string, names: ReadonlyArray<string>) =>
  names.filter((name) => text.includes(name));

const entryProblems = (page: Facts, sections: ReadonlyArray<Section>): ReadonlyArray<string> =>
  Option.match(sectionOf(page.path, sections), {
    onNone: () => [],
    onSome: ({ names }) => [
      ...named(page.title, names).map(
        (name) => `${page.path} names its section «${name}» in its title`
      ),
      ...named(page.description, names).map(
        (name) => `${page.path} names its section «${name}» in its description`
      ),
      ...names
        .filter((name) => page.crumbs.some((crumb) => crumb.includes(name)))
        .map((name) => `${page.path} names its section «${name}» in a BreadcrumbList`),
    ],
  });

const pageProblems = (
  page: Facts,
  linked: ReadonlySet<string>,
  sections: ReadonlyArray<Section>
): ReadonlyArray<string> => [
  ...(Option.contains(page.canonical, page.path) ? [] : [`${page.path} is not its own canonical`]),
  ...(page.noindex ? [`${page.path} is in the sitemap but says noindex`] : []),
  ...(page.headings === 1 ? [] : [`${page.path} has ${String(page.headings)} h1`]),
  ...(page.title === '' ? [`${page.path} has no title`] : []),
  ...(page.description === '' ? [`${page.path} has no description`] : []),
  ...(page.path === '/' || linked.has(page.path) ? [] : [`${page.path} has no link to it`]),
  ...(isEntry(page.path) ? entryProblems(page, sections) : []),
];

export function reportOf(
  pages: ReadonlyArray<Facts>,
  indexed: ReadonlySet<string>,
  sections: ReadonlyArray<Section>
): Report {
  const linked = new Set(pages.flatMap((page) => page.links));
  const listed = pages.filter((page) => indexed.has(page.path));
  const missing = [...indexed]
    .filter((path) => !pages.some((page) => page.path === path))
    .map((path) => `${path} is in the sitemap but was not built`);
  const titles = Array.groupBy(listed, (page) => page.title);
  const repeated = Object.entries(titles)
    .filter(([, group]) => group.length > 1)
    .map(
      ([title, group]) => `«${title}» is the title of ${group.map((page) => page.path).join(' ')}`
    );
  const entries = listed.filter((page) => isEntry(page.path));
  return {
    indexed: listed.length,
    entries: entries.length,
    problems: [
      ...missing,
      ...repeated,
      ...listed.flatMap((page) => pageProblems(page, linked, sections)),
    ],
  };
}
