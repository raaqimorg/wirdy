import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import type { Tile } from '../lib/collection';

export const BOARD = board({
  name: 'Related',
  layer: 'composite',
  props: Schema.Struct({ tiles: opaque<ReadonlyArray<Tile>>() }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: ({ tiles }: Library) => [
    { name: 'the other sections', props: { tiles: tiles.slice(1) } },
  ],
});
