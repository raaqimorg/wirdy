import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import type { Tile } from '../lib/collection';

export const BOARD = board({
  name: 'OccasionCard',
  layer: 'composite',
  props: Schema.Struct({
    tile: opaque<Tile>(),
    variant: Schema.Literals(['lead', 'row', 'compact']),
    motion: Schema.Literals(['live', 'still']),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [{ selector: '[data-live]', attribute: 'data-shown', values: [''] }],
  content: ({ tiles }: Library) => {
    const longest = tiles.toSorted((one, other) => other.heading.length - one.heading.length)[0];
    return [tiles[0], longest].flatMap((tile) =>
      tile === undefined ? [] : [{ name: tile.id, props: { tile } }]
    );
  },
});
