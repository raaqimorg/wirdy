import { board } from '../lib/board';
import { textProps } from '../lib/primitives';
import { SITE } from '../lib/site';

export const BOARD = board({
  name: 'Text',
  layer: 'primitive',
  props: textProps,
  content: () => [{ name: 'tagline', props: {}, slots: { default: SITE.tagline } }],
});
