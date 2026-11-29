import { board } from '../lib/board';
import { controlProps } from '../lib/primitives';

export const BOARD = board({
  name: 'Control',
  layer: 'primitive',
  props: controlProps,
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: () => [{ name: 'copy', props: {}, slots: { default: 'نسخ' } }],
});
