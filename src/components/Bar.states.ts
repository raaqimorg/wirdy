import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'Bar',
  layer: 'composite',
  legacy: true,
  props: Schema.Struct({
    menu: Schema.optionalKey(Schema.Boolean),
    stage: Schema.optionalKey(Schema.Boolean),
    home: Schema.optionalKey(Schema.Boolean),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: () => [{ name: 'empty', props: {} }],
});
