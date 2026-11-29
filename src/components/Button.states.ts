import { Schema } from 'effect';
import { board, opaque } from '../lib/board';
import type { TextStyle } from '../lib/primitives';

const href = Schema.optionalKey(Schema.String);
const place = Schema.optionalKey(Schema.String).annotateKey({ element: true });

export const BOARD = board({
  name: 'Button',
  layer: 'composite',
  props: Schema.Union([
    Schema.Struct({
      variant: Schema.optionalKey(Schema.Literals(['plain', 'primary'])),
      href,
      place,
    }),
    Schema.Struct({
      variant: Schema.Literal('text'),
      text: Schema.optionalKey(opaque<TextStyle>()),
      href,
      place,
    }),
    Schema.Struct({ variant: Schema.Literal('icon'), 'aria-label': Schema.String, href, place }),
  ]),
  interactions: ['rest', 'hover', 'focus', 'press'],
  content: () => [
    {
      name: 'save the image',
      props: {
        href: '/',
        text: { variant: 'fine', ink: 'current' },
        'aria-label': 'حفظ الصورة',
      },
      slots: { default: 'حفظ الصورة' },
    },
  ],
});
