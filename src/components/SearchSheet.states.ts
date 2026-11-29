import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'SearchSheet',
  layer: 'composite',
  props: Schema.Struct({ ground: Schema.Literals(['tone', 'paper']) }),
  runtime: [{ selector: 'dialog', attribute: 'open', values: [''] }],
  content: () => [{ name: 'closed', props: {} }],
});
