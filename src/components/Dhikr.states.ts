import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { dhikrSamplesOf } from '../canvas/samples';
import { slugOf } from '../lib/permalink';
import type { Dhikr } from '../lib/schema';

const fields = {
  data: opaque<Dhikr>(),
  body: Schema.String,
  slug: Schema.String,
};

export const BOARD = board({
  name: 'Dhikr',
  layer: 'composite',
  props: Schema.Union([
    Schema.Struct({ ...fields, where: Schema.Literal('page') }),
    Schema.Struct({
      ...fields,
      where: Schema.Literals(['list', 'choice']),
      heading: Schema.Literals(['h2', 'h3', 'h4']).annotateKey({ element: true }),
    }),
  ]),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [
    { selector: 'details', attribute: 'open', values: [''] },
    { selector: ':scope', attribute: 'data-wird', values: ['s', 'm'] },
    { selector: '[data-copied]', attribute: 'data-copied', values: ['yes', 'failed'] },
  ],
  content: (library: Library) =>
    dhikrSamplesOf(library).map(({ name, entry }) => ({
      name,
      props: { data: entry.data, body: entry.body ?? '', slug: slugOf(entry.id), heading: 'h3' },
    })),
});
