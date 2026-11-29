import { Effect, Option, Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import type { EmblemName } from '../lib/emblems';
import { dhikrSamplesOf, groupRunOf } from '../canvas/samples';
import { adhkarLabel } from '../lib/arabic';
import { eveningTitle } from '../lib/title';

const fields = { title: Schema.String, emblem: opaque<EmblemName>() };

const up = opaque<{ readonly href: string; readonly label: string }>();

export const BOARD = board({
  name: 'Banner',
  layer: 'composite',
  props: Schema.Union([
    Schema.Struct({
      ...fields,
      where: Schema.Literal('section'),
      forms: Schema.Literal('one'),
      kicker: Schema.String,
    }),
    Schema.Struct({
      ...fields,
      where: Schema.Literal('section'),
      forms: Schema.Literal('two'),
      kicker: Schema.String,
      eveningKicker: Schema.String,
    }),
    Schema.Struct({
      ...fields,
      where: Schema.Literal('entry'),
      forms: Schema.Literal('one'),
      up,
      lede: Schema.optionalKey(Schema.String),
    }),
    Schema.Struct({
      ...fields,
      where: Schema.Literal('entry'),
      forms: Schema.Literal('two'),
      up,
      lede: Schema.optionalKey(Schema.String),
      evening: Schema.optionalKey(Schema.String),
    }),
  ]),
  runtime: [{ selector: ':scope', attribute: 'data-wird', values: ['s', 'm'] }],
  content: (library: Library) =>
    dhikrSamplesOf(library)
      .filter(({ name }) => name === 'evening')
      .map(({ entry: { data, body } }) => {
        const section = library.adhkar.filter((entry) => entry.data.occasion === data.occasion);
        const at = (time: 'sabah' | 'masaa') =>
          adhkarLabel(
            section.filter((entry) => entry.data.mode === 'both' || entry.data.mode === time).length
          );
        const tile = library.tiles.find(({ id }) => id === data.occasion);
        return {
          name: 'dhikr with two forms',
          props: {
            title: data.title,
            emblem: data.occasion,
            evening: Option.getOrElse(
              Effect.runSync(eveningTitle(data.title, body ?? '')),
              () => data.title
            ),
            lede: data.group ?? groupRunOf(library).title,
            kicker: at('sabah'),
            eveningKicker: at('masaa'),
            up: { href: tile?.href ?? '/', label: tile?.heading ?? '' },
          },
        };
      }),
});
