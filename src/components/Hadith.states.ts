import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { hadithSamplesOf } from '../canvas/samples';
import { slugOf } from '../lib/permalink';
import type { Hadith } from '../lib/schema';
import type { Guide } from '../lib/site';

export const BOARD = board({
  name: 'Hadith',
  layer: 'composite',
  props: Schema.Struct({
    guide: opaque<Guide>(),
    data: opaque<Hadith>(),
    body: Schema.String,
    slug: Schema.String,
    where: Schema.Literals(['list', 'page']),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [
    { selector: 'details', attribute: 'open', values: [''] },
    { selector: '[data-copied]', attribute: 'data-copied', values: ['yes', 'failed'] },
  ],
  content: (library: Library) =>
    hadithSamplesOf(library).map(({ name, entry }) => ({
      name,
      props: {
        guide: entry.collection,
        data: entry.data,
        body: entry.body ?? '',
        slug: slugOf(entry.id),
      },
    })),
});
