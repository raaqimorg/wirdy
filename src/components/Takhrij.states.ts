import { Schema } from 'effect';
import { board } from '../lib/board';
import type { Library } from '../canvas/library';
import { takhrijLine } from '../lib/takhrij';

export const BOARD = board({
  name: 'Takhrij',
  layer: 'composite',
  props: Schema.Struct({ href: Schema.String, text: Schema.String }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: ({ adhkar }: Library) =>
    adhkar.slice(0, 1).map(({ data: { takhrij } }) => ({
      name: takhrij.grader,
      props: { href: takhrij.url, text: takhrijLine(takhrij) },
    })),
});
