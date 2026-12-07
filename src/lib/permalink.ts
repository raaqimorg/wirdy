import { Array, Data, Effect, Record, String } from 'effect';
import { sectionOf, type Occasion } from './occasions';
import { GUIDES, type Guide } from './site';

export function slugOf(id: string): string {
  return Array.lastNonEmpty(String.split(id, '/')).replace(/^\d+-/u, '');
}

export function dhikrPath(occasion: Occasion, slug: string): string {
  return `${sectionOf(occasion).path}${slug}/`;
}

export function dhikrAnchor(occasion: Occasion, slug: string): string {
  return `${sectionOf(occasion).path}#${slug}`;
}

export function hadithPath(guide: Guide, slug: string): string {
  return `${GUIDES[guide].path}${slug}/`;
}

export function hadithAnchor(guide: Guide, slug: string): string {
  return `${GUIDES[guide].path}#${slug}`;
}

export const CANONICAL_PAGES: ReadonlyArray<string> = [
  '/al-adhan-wa-al-masjid/allahumma-inni-asaluka-min-fadlik/',
  '/al-adhan-wa-al-masjid/subhanaka-allahumma-wa-bihamdika/',
  '/al-mawt-wa-al-janaiz/dua-al-musibah/',
  '/al-nas-wa-al-majalis/al-hamdu-lillah-ala-kulli-hal/',
  '/al-sabah-wa-al-masa/al-muawwidhat/',
  '/al-sabah-wa-al-masa/al-tahlil-ashran/',
  '/al-sabah-wa-al-masa/audhu-bi-kalimat-allah-al-tammat/',
  '/al-sabah-wa-al-masa/ayat-al-kursi/',
  '/al-sabah-wa-al-masa/fatir-al-samawat-wa-al-ard/',
  '/al-sabah-wa-al-masa/khawatim-al-baqarah/',
  '/al-sabah-wa-al-masa/subhan-allah-wa-bihamdihi/',
  '/al-sabah-wa-al-masa/taj-al-dhikr/',
  '/al-taam-wa-al-sharab/al-tasmiyah/',
  '/athna-al-salah/al-istiadhah/',
  '/athna-al-salah/allahumma-ighfir-li-ma-qaddamt/',
  '/bad-al-salah/al-tasbih-thalathan-wa-thalathin/',
  '/kull-waqt/afdal-al-dhikr/',
  '/kull-waqt/afdal-al-dua/',
  '/kull-waqt/al-salat-al-ibrahimiyyah/',
  '/kull-waqt/astaghfirullah-miah-marrah/',
  '/kull-waqt/la-hawla-wa-la-quwwata-illa-billah/',
];

export class UnnamedCanonical extends Data.TaggedError('UnnamedCanonical')<{
  readonly message: string;
}> {}

type Page = { readonly path: string; readonly headline: string };

export const canonicalPathsOf = (
  pages: ReadonlyArray<Page>,
  named: ReadonlyArray<string>
): Effect.Effect<ReadonlyMap<string, string>, UnnamedCanonical> =>
  Effect.gen(function* () {
    const shared = Record.values(Array.groupBy(pages, ({ headline }) => headline)).filter(
      (group) => group.length > 1
    );
    const canonical = new Map(pages.map(({ path }): [string, string] => [path, path]));
    for (const group of shared) {
      const chosen = group.filter(({ path }) => named.includes(path));
      const paths = group.map(({ path }) => path).join(', ');
      const [first] = chosen;
      if (first === undefined || chosen.length > 1) {
        return yield* new UnnamedCanonical({
          message: `«${Array.headNonEmpty(group).headline}» is on ${paths}: name exactly one of them in CANONICAL_PAGES`,
        });
      }
      for (const { path } of group) canonical.set(path, first.path);
    }
    const stale = named.filter(
      (path) => !shared.some((group) => group.some((page) => page.path === path))
    );
    if (stale.length > 0) {
      return yield* new UnnamedCanonical({
        message: `${stale.join(', ')} in CANONICAL_PAGES shares its headline with no other page`,
      });
    }
    return canonical;
  });
