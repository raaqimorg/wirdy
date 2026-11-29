import { Schema } from 'effect';
import { board } from '../lib/board';
import { OCCASIONS } from '../lib/occasions';

export const BOARD = board({
  name: 'Closing',
  layer: 'composite',
  props: Schema.Struct({ text: Schema.String }),
  runtime: [{ selector: ':scope', attribute: 'data-wird', values: ['s', 'm'] }],
  content: () => [
    { name: 'two forms', props: { text: 'تمت أذكار {{الصباح|المساء}}' } },
    ...OCCASIONS.slice(1, 2).map(({ title }) => ({
      name: 'one form',
      props: { text: `تمت ${title}` },
    })),
  ],
});
