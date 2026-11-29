import { Schema } from 'effect';
import { timesLabel } from '../lib/arabic';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'Badge',
  layer: 'composite',
  props: Schema.Struct({}),
  content: () => [{ name: 'count', props: {}, slots: { default: timesLabel(33) } }],
});
