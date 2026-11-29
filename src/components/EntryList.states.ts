import { Schema } from 'effect';
import { board } from '../lib/board';
import type { Library } from '../canvas/library';

export const BOARD = board({
  name: 'EntryList',
  layer: 'composite',
  props: Schema.Struct({
    variant: Schema.optionalKey(Schema.Literals(['plain', 'titled', 'single'])),
  }),
  content: ({ adhkar }: Library) => [
    {
      name: 'three titles',
      props: {},
      slots: {
        default: adhkar
          .slice(0, 3)
          .map(({ data }) => `<li>${data.title}</li>`)
          .join(''),
      },
    },
  ],
});
