import { Effect, Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { Library } from '../canvas/library';
import { dhikrSamplesOf } from '../canvas/samples';
import { homeCardFile } from '../lib/card';
import { copyOf, type Copy } from '../lib/copy';
import { dhikrPath, slugOf } from '../lib/permalink';

export const BOARD = board({
  name: 'DhikrActions',
  layer: 'composite',
  props: Schema.Struct({
    href: Schema.String,
    title: Schema.String,
    image: Schema.String,
    file: Schema.String,
    copy: opaque<Copy>(),
  }),
  interactions: ['rest', 'hover', 'focus', 'press'],
  runtime: [{ selector: '[data-copied]', attribute: 'data-copied', values: ['yes', 'failed'] }],
  content: (library: Library) =>
    dhikrSamplesOf(library)
      .slice(0, 1)
      .map(({ name, entry }) => ({
        name,
        props: {
          href: dhikrPath(entry.data.occasion, slugOf(entry.id)),
          title: entry.data.title,
          image: `/${homeCardFile()}`,
          file: `wirdy-${slugOf(entry.id)}.png`,
          copy: Effect.runSync(copyOf(entry.data, entry.body ?? '')),
        },
      })),
});
