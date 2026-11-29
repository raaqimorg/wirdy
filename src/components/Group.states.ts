import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { choiceRunOf, groupRunOf, paragraphOf } from '../canvas/samples';
import type { AdhkarEntry } from '../lib/collection';

export const BOARD = board({
  name: 'Group',
  layer: 'composite',
  props: Schema.Struct({
    title: Schema.optionalKey(Schema.String),
    entries: Schema.optionalKey(opaque<ReadonlyArray<AdhkarEntry>>()),
  }),
  runtime: [{ selector: 'details', attribute: 'open', values: [''] }],
  content: (library: Library) => {
    const { title, entries } = groupRunOf(library);
    return [
      { name: 'adhkar', props: { title, entries }, slots: { default: paragraphOf(title) } },
      { name: 'a choice', props: { title, entries: choiceRunOf(library) } },
    ];
  },
});
