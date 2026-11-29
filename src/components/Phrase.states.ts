import { Effect, Schema } from 'effect';
import { board } from '../lib/board';
import type { Library } from '../canvas/library';
import { dhikrSamplesOf, textOf } from '../canvas/samples';
import { phrasesOf } from '../lib/phrases';

export const BOARD = board({
  name: 'Phrase',
  layer: 'composite',
  props: Schema.Struct({ text: Schema.String, count: Schema.Number }),
  runtime: [{ selector: ':scope', attribute: 'data-wird', values: ['s', 'm'] }],
  content: (library: Library) =>
    dhikrSamplesOf(library)
      .filter(({ name }) => name === 'phrases')
      .flatMap(({ entry: { data, body } }) => {
        const phrases = Effect.runSync(phrasesOf(textOf(body), data.counts ?? []));
        return [phrases[0], phrases.at(-1)].flatMap((phrase, index) =>
          phrase === undefined ? [] : [{ name: index === 0 ? 'first' : 'last', props: phrase }]
        );
      }),
});
