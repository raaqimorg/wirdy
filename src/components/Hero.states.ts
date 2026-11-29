import { Schema } from 'effect';
import { board } from '../lib/board';
import { SITE } from '../lib/site';

export const BOARD = board({
  name: 'Hero',
  layer: 'composite',
  props: Schema.Struct({ more: Schema.String }),
  content: () => [
    {
      name: 'home',
      props: { more: SITE.promise.more },
      slots: { default: `${SITE.promise.before} ﷺ ${SITE.promise.after}` },
    },
    {
      name: 'not found',
      props: { more: 'اختر قسما، أو ابحث عن الذكر' },
      slots: { default: 'لم نجد هذه الصفحة،' },
    },
  ],
});
