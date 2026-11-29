import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Guide } from '../lib/site';
import type { HadithEntry } from '../lib/collection';

export const BOARD = board({
  name: 'GuideHadithPage',
  layer: 'template',
  props: Schema.Struct({
    guide: opaque<Guide>(),
    entry: opaque<HadithEntry>(),
    previous: Schema.optionalKey(opaque<HadithEntry>()),
    next: Schema.optionalKey(opaque<HadithEntry>()),
  }),
  content: () => [],
});
