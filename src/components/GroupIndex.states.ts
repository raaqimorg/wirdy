import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';

export const BOARD = board({
  name: 'GroupIndex',
  layer: 'composite',
  props: Schema.Struct({ groups: opaque<ReadonlyArray<string>>() }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: ({ adhkar }: Library) => {
    const groups = [
      ...new Set(adhkar.flatMap(({ data }) => (data.group === undefined ? [] : [data.group]))),
    ];
    return [
      { name: 'three groups', props: { groups: groups.slice(0, 3) } },
      { name: 'every group', props: { groups } },
    ];
  },
});
