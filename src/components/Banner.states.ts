import { Effect, Option, Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { OCCASION_IDS } from '../lib/occasions';
import { GUIDE_IDS } from '../lib/site';
import { dhikrSamplesOf, groupRunOf } from '../canvas/samples';
import { adhkarLabel } from '../lib/arabic';
import { eveningTitle } from '../lib/title';

export const BOARD = board({
  name: 'Banner',
  layer: 'composite',
  legacy: true,
  props: Schema.Struct({
    title: Schema.String,
    evening: Schema.optionalKey(Schema.String),
    lede: Schema.optionalKey(Schema.String),
    kicker: Schema.optionalKey(Schema.String),
    eveningKicker: Schema.optionalKey(Schema.String),
    up: Schema.optionalKey(opaque<{ readonly href: string; readonly label: string }>()),
    emblem: Schema.optionalKey(Schema.Literals([...OCCASION_IDS, ...GUIDE_IDS])),
    turns: Schema.optionalKey(Schema.Boolean),
  }),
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
