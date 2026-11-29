import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import type { Tile } from '../lib/collection';

export const BOARD = board({
  name: 'CardGrid',
  layer: 'composite',
  props: Schema.Struct({
    tiles: opaque<ReadonlyArray<Tile>>(),
    variant: Schema.Literals(['featured', 'compact']),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: ({ tiles }: Library) => [{ name: 'every section', props: { tiles } }],
});
