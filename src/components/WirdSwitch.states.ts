import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'WirdSwitch',
  layer: 'composite',
  props: Schema.Struct({}),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [{ selector: ':scope', attribute: 'data-wird', values: ['s', 'm'] }],
  content: () => [{ name: 'switch', props: {} }],
});
