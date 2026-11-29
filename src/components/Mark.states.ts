import { Schema } from 'effect';
import { board } from '../lib/board';

export const BOARD = board({
  name: 'Mark',
  layer: 'composite',
  props: Schema.Struct({
    inks: Schema.optionalKey(Schema.Literals(['own', 'stage', 'plain'])),
    place: Schema.optionalKey(Schema.String).annotateKey({ element: true }),
  }),
  content: () => [{ name: 'drawn', props: {} }],
});
