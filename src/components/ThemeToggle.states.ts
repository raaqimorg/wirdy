import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'ThemeToggle',
  layer: 'composite',
  props: Schema.Struct({}),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [
    { selector: '[data-theme-toggle]', attribute: 'aria-pressed', values: ['true', 'false'] },
  ],
  content: () => [{ name: 'toggle', props: {} }],
});
