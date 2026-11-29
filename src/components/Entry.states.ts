import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { dhikrSamplesOf, paragraphOf, textOf } from '../canvas/samples';
import { timesLabel } from '../lib/arabic';
import type { Dhikr } from '../lib/schema';

const line = Schema.optionalKey(Schema.String).annotateKey({ content: true });

const fields = {
  takhrij: opaque<Dhikr['takhrij']>(),
  id: Schema.String,
  title: Schema.String,
  count: line,
  moment: line,
  how: line,
  rawi: line,
  fadl: line,
  text: Schema.Literals(['plain', 'quran', 'phrases']),
  time: Schema.optionalKey(Schema.Literals(['sabah', 'masaa'])),
};

export const BOARD = board({
  name: 'Entry',
  layer: 'composite',
  props: Schema.Union([
    Schema.Struct({ ...fields, place: Schema.Literal('page') }),
    Schema.Struct({
      ...fields,
      place: Schema.Literals(['list', 'choice']),
      heading: Schema.Literals(['h2', 'h3', 'h4']).annotateKey({ element: true }),
      name: Schema.optionalKey(Schema.String),
    }),
  ]),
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
          heading: 'h3',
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
