import { Schema } from 'effect';
import { board } from '../lib/board';
import { paragraphOf } from '../canvas/samples';

export const BOARD = board({
  name: 'ReadingProgress',
  layer: 'composite',
  props: Schema.Struct({}),
  content: () => [{ name: 'a line', props: {}, slots: { default: paragraphOf('تمت') } }],
});
