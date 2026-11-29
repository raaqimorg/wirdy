import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'SkipLink',
  layer: 'composite',
  props: Schema.Struct({}),
  interactions: ['rest', 'focus'],
  content: () => [{ name: 'link', props: {} }],
});
