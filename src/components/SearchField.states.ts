import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'SearchField',
  layer: 'composite',
  props: Schema.Struct({}),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: () => [{ name: 'empty', props: {} }],
});
