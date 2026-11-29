import { Schema } from 'effect';
import { board } from '../lib/board';
import type { Library } from '../canvas/library';
import { dhikrSamplesOf } from '../canvas/samples';

export const BOARD = board({
  name: 'VariantText',
  layer: 'composite',
  props: Schema.Struct({ text: Schema.String }),
  runtime: [{ selector: ':scope', attribute: 'data-wird', values: ['s', 'm'] }],
  content: (library: Library) =>
    dhikrSamplesOf(library)
      .filter(({ name }) => name === 'evening' || name === 'shortest')
      .map(({ name, entry }) => ({ name, props: { text: (entry.body ?? '').trim() } })),
});
