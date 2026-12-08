import { getCollection } from 'astro:content';
import { Array, Data, Effect, Option, Order } from 'effect';
import { adhkarLabel, hadithLabel } from './arabic';
import type { EmblemName } from './emblems';
import { foldOf, suwarOf } from './lead';
import { runsByGroup, type Run } from './groups';
import { BORROWED, listed, OCCASIONS, type Borrowed, type Occasion } from './occasions';
import {
  CANONICAL_PAGES,
  canonicalPathsOf,
  dhikrAnchor,
  dhikrPath,
  hadithAnchor,
  slugOf,
  type UnnamedCanonical,
} from './permalink';
import { orderOf, placeOf, type Dhikr, type Hadith } from './schema';
import { GUIDE_IDS, GUIDES, SECTION_IDS, type Guide } from './site';
import { NAMES_JOIN, type SearchRow } from './search';
import { titleIn } from './title';
import { formOf, hasVariants, type MalformedMarker } from './variants';

export type { SearchRow } from './search';

type Placed<D> = {
  readonly id: string;
  readonly data: D;
  readonly body: string;
};

export type AdhkarEntry = Placed<Dhikr>;
export type HadithEntry = Placed<Hadith>;

export type Tile = {
  readonly id: EmblemName;
  readonly heading: string;
  readonly color: string;
  readonly note: string;
  readonly href: string;
};

const byOrder = Order.mapInput(
  Order.Number,
  (entry: { readonly data: { readonly order: number } }) => entry.data.order
);

export const bodyOf = (entry: { readonly body?: string | undefined }): string => entry.body ?? '';

const allAdhkar: Effect.Effect<ReadonlyArray<AdhkarEntry>> = Effect.flatMap(
  Effect.promise(() => getCollection('adhkar')),
  (entries) =>
    Effect.forEach(entries, ({ id, data, body }) =>
      Effect.map(placeOf(id), (place) => ({ id, data: { ...data, ...place }, body: body ?? '' }))
    ).pipe(Effect.orDie)
);

export const adhkarOf = (occasion: Occasion): Effect.Effect<ReadonlyArray<AdhkarEntry>> =>
  Effect.map(allAdhkar, (entries) =>
    Array.sort(
      entries.filter((entry) => entry.data.occasion === occasion),
      byOrder
    )
  );

export class MissingBorrowed extends Data.TaggedError('MissingBorrowed')<{
  readonly message: string;
}> {}

export const pageRunsOf = (
  occasion: Occasion
): Effect.Effect<ReadonlyArray<Run<AdhkarEntry>>, MissingBorrowed> =>
  Effect.gen(function* () {
    const all = yield* allAdhkar;
    const own = Array.sort(
      all.filter((entry) => entry.data.occasion === occasion),
      byOrder
    );
    const { first, last } = BORROWED[occasion] ?? { first: [], last: [] };
    const runOf = ({ from, slug, group }: Borrowed) =>
      Option.match(
        Array.findFirst(all, (entry) => entry.data.occasion === from && slugOf(entry.id) === slug),
        {
          onNone: () =>
            Effect.fail(
              new MissingBorrowed({
                message: `${occasion} shows ${from}/${slug}, which is not there`,
              })
            ),
          onSome: (entry) =>
            Effect.succeed({
              group: Option.some(group),
              items: Array.of({ ...entry, data: { ...entry.data, group } }),
            }),
        }
      );
    const before = yield* Effect.forEach(first, runOf);
    const after = yield* Effect.forEach(last, runOf);
    return [...before, ...runsByGroup(own), ...after];
  });

export const hadithsOf = (guide: Guide): Effect.Effect<ReadonlyArray<HadithEntry>> =>
  Effect.flatMap(
    Effect.promise(() => getCollection(guide)),
    (entries) =>
      Effect.map(
        Effect.forEach(entries, ({ id, data, body }) =>
          Effect.map(orderOf(id), (order) => ({ id, data: { ...data, order }, body: body ?? '' }))
        ).pipe(Effect.orDie),
        (placed) => Array.sort(placed, byOrder)
      )
  );

export const adhkarCanonicals: Effect.Effect<
  ReadonlyMap<string, string>,
  UnnamedCanonical
> = Effect.flatMap(
  Effect.forEach(OCCASIONS, ({ id }) => adhkarOf(id)),
  (lists) =>
    canonicalPathsOf(
      lists.flat().map(({ id, data }) => ({
        path: dhikrPath(data.occasion, slugOf(id)),
        headline: data.headline,
      })),
      CANONICAL_PAGES
    )
);

type Written<D> = {
  readonly id: string;
  readonly data: D;
  readonly body?: string | undefined;
};

export const guideTileOf = (id: Guide, entries: ReadonlyArray<unknown>): Tile => ({
  id,
  heading: GUIDES[id].heading,
  color: GUIDES[id].color,
  note: hadithLabel(entries.length),
  href: GUIDES[id].path,
});

export const occasionTileOf = (
  { id, path, heading, color }: (typeof OCCASIONS)[number],
  entries: ReadonlyArray<Written<Dhikr>>
): Tile => ({
  id,
  heading,
  color,
  note: adhkarLabel(entries.filter(({ data }) => listed(data.mode)).length),
  href: path,
});

export const guideTiles: Effect.Effect<ReadonlyArray<Tile>> = Effect.forEach(
  GUIDE_IDS,
  (id) => Effect.map(hadithsOf(id), (entries) => guideTileOf(id, entries)),
  { concurrency: 'unbounded' }
);

export const occasionTiles: Effect.Effect<ReadonlyArray<Tile>> = Effect.forEach(
  OCCASIONS,
  (occasion) => Effect.map(adhkarOf(occasion.id), (entries) => occasionTileOf(occasion, entries)),
  { concurrency: 'unbounded' }
);

const bySection = Order.mapInput(Order.Number, (tile: Tile) => SECTION_IDS.indexOf(tile.id));

export const sectionTiles: Effect.Effect<ReadonlyArray<Tile>> = Effect.map(
  Effect.all([occasionTiles, guideTiles]),
  ([occasions, guides]) => Array.sort([...occasions, ...guides], bySection)
);

function shownAyat(data: Dhikr, text: string): string {
  const suwar = Option.getOrElse(suwarOf(data, text), () => []);
  return suwar.flatMap((ayat) => (data.ayat === 'fold' ? foldOf(ayat).shown : ayat)).join(' ');
}

export const adhkarRow = (
  section: (typeof OCCASIONS)[number],
  { id, data, body }: Written<Dhikr>
): Effect.Effect<SearchRow, MalformedMarker> =>
  Effect.gen(function* () {
    const text = bodyOf({ body }).trim();
    const words = data.quran ? shownAyat(data, text) : yield* formOf(text, 'sabah');
    const also = hasVariants(text) ? Option.some(yield* formOf(text, 'masaa')) : Option.none();
    const about = [data.when, data.how, data.fadl].filter((part) => part !== undefined).join(' ');
    return {
      title: titleIn(data, section.heading),
      ...(data.names !== undefined && { names: data.names.join(NAMES_JOIN) }),
      words,
      ...Option.match(also, { onNone: () => ({}), onSome: (evening) => ({ also: evening }) }),
      ...(about !== '' && { about }),
      source: data.takhrij.source,
      heading: section.heading,
      color: section.color,
      emblem: section.id,
      ...(data.group !== undefined && { group: data.group }),
      ...(data.quran && { quran: true }),
      href: dhikrAnchor(data.occasion, slugOf(id)),
    };
  });

export const hadithRow = (guide: Guide, { id, data, body }: Written<Hadith>): SearchRow => ({
  title: data.title,
  words: bodyOf({ body }).trim(),
  about: data.rawi,
  source: data.takhrij.source,
  heading: GUIDES[guide].heading,
  color: GUIDES[guide].color,
  emblem: guide,
  group: data.group,
  href: hadithAnchor(guide, slugOf(id)),
});

export const searchRows: Effect.Effect<ReadonlyArray<SearchRow>, MalformedMarker> = Effect.gen(
  function* () {
    const adhkar = yield* Effect.forEach(OCCASIONS, (occasion) =>
      Effect.flatMap(adhkarOf(occasion.id), (entries) =>
        Effect.forEach(entries, (entry) => adhkarRow(occasion, entry))
      )
    );
    const hadiths = yield* Effect.forEach(GUIDE_IDS, (guide) =>
      Effect.map(hadithsOf(guide), (entries) =>
        Array.map(entries, (entry) => hadithRow(guide, entry))
      )
    );
    return [...adhkar.flat(), ...hadiths.flat()];
  }
);
