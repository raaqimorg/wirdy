import { Effect } from 'effect';
import {
  adhkarRow,
  guideTileOf,
  hadithRow,
  occasionTileOf,
  type AdhkarEntry,
  type HadithEntry,
  type SearchRow,
  type Tile,
} from '../lib/collection';
import { OCCASIONS } from '../lib/occasions';
import { readAdhkar, readHadiths } from '../lib/records';
import { GUIDE_IDS, type Guide } from '../lib/site';

export type Library = {
  readonly adhkar: ReadonlyArray<AdhkarEntry>;
  readonly hadiths: ReadonlyArray<{ readonly guide: Guide; readonly entry: HadithEntry }>;
  readonly tiles: ReadonlyArray<Tile>;
  readonly rows: ReadonlyArray<SearchRow>;
};

export const readLibrary = Effect.gen(function* () {
  const written = yield* readAdhkar;
  const adhkar = OCCASIONS.flatMap(({ id }) =>
    written
      .filter(({ data }) => data.occasion === id)
      .toSorted((one, other) => one.data.order - other.data.order)
      .map((entry): AdhkarEntry => Object.assign({ collection: 'adhkar' as const }, entry))
  );
  const guides = yield* Effect.forEach(GUIDE_IDS, (guide) =>
    Effect.map(readHadiths(guide), (entries) =>
      entries
        .toSorted((one, other) => one.data.order - other.data.order)
        .map(({ slug, data, body }) => ({
          guide,
          entry: { id: slug, data, body, collection: guide } as HadithEntry,
        }))
    )
  );
  const hadiths = guides.flat();
  const rows = yield* Effect.forEach(OCCASIONS, (occasion) =>
    Effect.forEach(
      adhkar.filter(({ data }) => data.occasion === occasion.id),
      (entry) => adhkarRow(occasion, entry)
    )
  );
  return {
    adhkar,
    hadiths,
    tiles: [
      ...OCCASIONS.map((occasion) =>
        occasionTileOf(
          occasion,
          adhkar.filter(({ data }) => data.occasion === occasion.id)
        )
      ),
      ...GUIDE_IDS.map((guide) =>
        guideTileOf(
          guide,
          hadiths.filter((hadith) => hadith.guide === guide)
        )
      ),
    ],
    rows: [...rows.flat(), ...hadiths.map(({ guide, entry }) => hadithRow(guide, entry))],
  } satisfies Library;
});
