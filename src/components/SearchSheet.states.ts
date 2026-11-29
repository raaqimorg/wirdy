import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'SearchSheet',
  layer: 'composite',
  legacy: true,
  props: Schema.Struct({ stage: Schema.optionalKey(Schema.Boolean) }),
  runtime: [{ selector: 'dialog', attribute: 'open', values: [''] }],
  content: () => [{ name: 'closed', props: {} }],
});
