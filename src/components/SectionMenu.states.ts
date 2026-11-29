import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'SectionMenu',
  layer: 'composite',
  props: Schema.Struct({}),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [
    { selector: 'dialog', attribute: 'open', values: [''] },
    { selector: 'dialog', attribute: 'data-size', values: ['expanded'] },
  ],
  content: () => [{ name: 'every section', props: {} }],
});
