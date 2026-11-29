import type { Library } from '../canvas/library';
import { board } from '../lib/board';
import { stackProps } from '../lib/primitives';

export const BOARD = board({
  name: 'Stack',
  layer: 'primitive',
  props: stackProps,
  content: ({ tiles }: Library) => [
    {
      name: 'four sections',
      props: {},
      slots: {
        default: tiles
          .slice(0, 4)
          .map(({ heading }) => `<span class="canvas-sample">${heading}</span>`)
          .join(''),
      },
    },
  ],
});
