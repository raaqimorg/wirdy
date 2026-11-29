import { Schema } from 'effect';
import { board } from '../lib/board';
import { GUIDE_IDS } from '../lib/site';

export const BOARD = board({
  name: 'GuidePage',
  layer: 'template',
  props: Schema.Struct({ guide: Schema.Literals(GUIDE_IDS) }),
  content: () => [],
});
