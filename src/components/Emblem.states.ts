import { Schema } from 'effect';
import { board } from '../lib/board';
import { OCCASION_IDS } from '../lib/occasions';
import { GUIDE_IDS } from '../lib/site';

export const BOARD = board({
  name: 'Emblem',
  layer: 'composite',
  legacy: true,
  props: Schema.Struct({
    name: Schema.Literals([...OCCASION_IDS, ...GUIDE_IDS]),
    motion: Schema.optionalKey(Schema.Literals(['live', 'still'])),
    place: Schema.optionalKey(Schema.String).annotateKey({ element: true }),
  }),
  runtime: [{ selector: '[data-live]', attribute: 'data-shown', values: [''] }],
  content: () => [{ name: 'drawn', props: {} }],
});
