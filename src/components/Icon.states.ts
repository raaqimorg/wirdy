import { Record, Schema } from 'effect';
import { board } from '../lib/board';
import { ICONS } from '../lib/icons';

export const BOARD = board({
  name: 'Icon',
  layer: 'composite',
  props: Schema.Struct({
    name: Schema.Literals(Record.keys(ICONS)),
    ink: Schema.optionalKey(Schema.Literals(['faint', 'tone'])),
    place: Schema.optionalKey(Schema.String).annotateKey({ element: true }),
  }),
  content: () => [{ name: 'drawn', props: {} }],
});
