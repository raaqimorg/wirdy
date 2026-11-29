import { Option, Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { textOf } from '../canvas/samples';
import { surahLabel } from '../lib/arabic';
import { foldOf, suwarOf } from '../lib/lead';

export const BOARD = board({
  name: 'Surah',
  layer: 'composite',
  props: Schema.Struct({
    ayat: opaque<ReadonlyArray<string>>(),
    rest: Schema.optionalKey(opaque<ReadonlyArray<string>>()),
    from: Schema.Number,
    place: Schema.optionalKey(Schema.String),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [{ selector: 'details', attribute: 'open', values: [''] }],
  content: ({ adhkar }: Library) =>
    adhkar
      .filter(({ data }) => data.ayat === 'fold')
      .slice(0, 1)
      .flatMap(({ data, body }) =>
        Option.getOrElse(suwarOf(data, textOf(body)), () => [])
          .slice(0, 1)
          .map((ayat) => {
            const { shown, rest } = foldOf(ayat);
            return {
              name: 'folded',
              props: { ayat: shown, rest, from: data.from?.[0] ?? 1, place: surahLabel(2) },
            };
          })
      ),
});
