import { Schema } from 'effect';
import { board } from '../lib/board';
import type { Library } from '../canvas/library';

export const BOARD = board({
  name: 'SearchHead',
  layer: 'composite',
  props: Schema.Struct({ heading: Schema.String, color: Schema.String }),
  content: ({ tiles }: Library) =>
    tiles.slice(0, 2).map(({ id, heading, color }) => ({ name: id, props: { heading, color } })),
});
