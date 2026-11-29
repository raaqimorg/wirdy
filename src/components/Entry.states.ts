import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { dhikrSamplesOf, paragraphOf, textOf } from '../canvas/samples';
import { timesLabel } from '../lib/arabic';
import type { Dhikr } from '../lib/schema';

export const BOARD = board({
  name: 'Entry',
  layer: 'composite',
  legacy: true,
  props: Schema.Struct({
    takhrij: opaque<Dhikr['takhrij']>(),
    id: Schema.optionalKey(Schema.String),
    title: Schema.optionalKey(Schema.String),
    name: Schema.optionalKey(Schema.String),
    heading: Schema.optionalKey(Schema.Literals(['h2', 'h3', 'h4'])),
    count: Schema.optionalKey(Schema.String),
    moment: Schema.optionalKey(Schema.String),
    how: Schema.optionalKey(Schema.String),
    rawi: Schema.optionalKey(Schema.String),
    fadl: Schema.optionalKey(Schema.String),
    single: Schema.optionalKey(Schema.Boolean),
    nested: Schema.optionalKey(Schema.Boolean),
    kind: Schema.optionalKey(Schema.Literal('quran')),
    phrases: Schema.optionalKey(Schema.Boolean),
    time: Schema.optionalKey(Schema.Literals(['sabah', 'masaa'])),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [{ selector: 'details', attribute: 'open', values: [''] }],
  content: (library: Library) => {
    const hadith = library.hadiths[0]?.entry.data.rawi ?? '';
    return dhikrSamplesOf(library)
      .filter(({ name }) => name === 'fadl')
      .map(({ name, entry: { id, data, body } }) => ({
        name,
        props: {
          takhrij: data.takhrij,
          id,
          title: data.title,
          name: data.title,
          count: timesLabel(Math.max(data.count, 3)),
          moment: data.when ?? data.title,
          how: data.how ?? data.title,
          rawi: hadith,
          fadl: data.fadl ?? '',
        },
        slots: { default: paragraphOf(textOf(body)) },
      }));
  },
});
