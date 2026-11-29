import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { choiceRunOf } from '../canvas/samples';
import type { AdhkarEntry } from '../lib/collection';

export const BOARD = board({
  name: 'Choices',
  layer: 'composite',
  props: Schema.Struct({ entries: opaque<ReadonlyArray<AdhkarEntry>>() }),
  runtime: [
    { selector: 'details', attribute: 'open', values: [''] },
    { selector: ':scope', attribute: 'data-wird', values: ['s', 'm'] },
  ],
  content: (library: Library) => [{ name: 'a choice', props: { entries: choiceRunOf(library) } }],
});
