import type { Library } from '../canvas/library';
import { paragraphOf } from '../canvas/samples';
import { board } from '../lib/board';
import { surfaceProps } from '../lib/primitives';

export const BOARD = board({
  name: 'Surface',
  layer: 'primitive',
  props: surfaceProps,
  content: ({ tiles }: Library) =>
    tiles.slice(0, 1).map(({ heading }) => ({
      name: 'section name',
      props: {},
      slots: { default: paragraphOf(heading) },
    })),
});
