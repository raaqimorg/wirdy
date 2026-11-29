import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { hadithPath, slugOf } from '../lib/permalink';

export const BOARD = board({
  name: 'Neighbours',
  layer: 'composite',
  props: Schema.Struct({
    links: opaque<
      ReadonlyArray<{
        readonly label: string;
        readonly title: string;
        readonly context?: string | undefined;
        readonly href: string;
      }>
    >(),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: ({ hadiths }: Library) => {
    const [previous, next] = hadiths.slice(0, 2).map(({ guide, entry }) => ({
      title: entry.data.title,
      href: hadithPath(guide, slugOf(entry.id)),
    }));
    const before = previous === undefined ? [] : [{ label: 'السابق', ...previous }];
    const after = next === undefined ? [] : [{ label: 'التالي', ...next }];
    return [
      { name: 'both', props: { links: [...before, ...after] } },
      { name: 'previous only', props: { links: before } },
      { name: 'next only', props: { links: after } },
    ];
  },
});
