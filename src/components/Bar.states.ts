import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'Bar',
  layer: 'composite',
  props: Schema.Struct({ place: Schema.Literals(['home', 'section']) }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: () => [{ name: 'empty', props: {} }],
});
