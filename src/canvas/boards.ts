import type { experimental_AstroContainer as AstroContainer } from 'astro/container';
import type { Schema } from 'effect';
import type { Board } from '../lib/board';
import { hadithPath, slugOf } from '../lib/permalink';
import { GUIDE_IDS, GUIDES } from '../lib/site';
import type { Library } from './library';

export type Component = Parameters<AstroContainer['renderToString']>[0];

export type Page = { readonly name: string; readonly path: string };

export type Shown = {
  readonly board: Board<Schema.Top, Library>;
  readonly component: Component;
  readonly file: string;
  readonly pages?: (library: Library) => ReadonlyArray<Page>;
};

const COMPONENTS = import.meta.glob<Component>('../components/*.astro', {
  eager: true,
  import: 'default',
});

const STATES = import.meta.glob<Board<Schema.Top, Library>>('../components/*.states.ts', {
  eager: true,
  import: 'BOARD',
});

const nameOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1).split('.')[0] ?? '';

const guidePages = (): ReadonlyArray<Page> =>
  GUIDE_IDS.map((guide) => ({ name: guide, path: GUIDES[guide].path }));

const hadithPages = ({ hadiths }: Library): ReadonlyArray<Page> =>
  [
    { name: 'first', hadith: hadiths[0] },
    { name: 'middle', hadith: hadiths[1] },
    { name: 'last', hadith: hadiths.at(-1) },
  ].flatMap(({ name, hadith }) =>
    hadith === undefined ? [] : [{ name, path: hadithPath(hadith.guide, slugOf(hadith.entry.id)) }]
  );

const PAGES: Readonly<Record<string, (library: Library) => ReadonlyArray<Page>>> = {
  GuidePage: guidePages,
  GuideHadithPage: hadithPages,
};

export const COMPONENT_NAMES: ReadonlyArray<string> = Object.keys(COMPONENTS).map((path) =>
  nameOf(path)
);

export const BOARDS: ReadonlyArray<Shown> = Object.entries(STATES).flatMap(([path, board]) => {
  const file = nameOf(path);
  const component = COMPONENTS[`../components/${file}.astro`];
  const pages = PAGES[file];
  if (component === undefined) return [];
  return [pages === undefined ? { board, component, file } : { board, component, file, pages }];
});
