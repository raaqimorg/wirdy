import { Effect, Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { occasionPostersOf, type Poster } from '../lib/poster';
import { OCCASION_IDS } from '../lib/occasions';

export const BOARD = board({
  name: 'PosterMenu',
  layer: 'composite',
  props: Schema.Struct({ posters: opaque<ReadonlyArray<Poster>>() }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [{ selector: 'dialog', attribute: 'open', values: [''] }],
  content: ({ adhkar }: Library) =>
    OCCASION_IDS.slice(0, 1).map((occasion) => ({
      name: occasion,
      props: {
        posters: Effect.runSync(
          occasionPostersOf(
            occasion,
            adhkar.map(({ id, data, body }) => ({ id, data, body: body ?? '' }))
          )
        ),
      },
    })),
});
