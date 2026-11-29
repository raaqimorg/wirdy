import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import type { SearchRow } from '../lib/collection';

export const BOARD = board({
  name: 'SearchRow',
  layer: 'composite',
  props: Schema.Struct({ row: opaque<SearchRow>() }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: ({ rows }: Library) =>
    [
      { name: 'dhikr', row: rows.find((row) => row.quran !== true && row.also === undefined) },
      { name: 'evening form', row: rows.find((row) => row.also !== undefined) },
      { name: 'quran', row: rows.find((row) => row.quran === true) },
      { name: 'hadith', row: rows.at(-1) },
    ].flatMap(({ name, row }) => (row === undefined ? [] : [{ name, props: { row } }])),
});
