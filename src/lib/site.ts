import { Array, Record } from 'effect';
import { OCCASION_IDS, type Occasion } from './occasions';
import { chromaOf, DEEP_LIGHTNESS, hexFromOklch, toneOf } from './tone';

export const SITE = {
  name: 'وِردي',
  url: 'https://wirdy.site',
  domain: 'wirdy.site',
  tagline: 'أذكار اليوم والليلة',
  promise: {
    before: 'لا ذكر هنا إلا ما صح عن النبي',
    after: '،',
    more: 'بدرجته ومصدره',
  },
  title: 'وِردي: أذكار الصباح والمساء والنوم وأدبار الصلوات',
  description:
    'أذكار الصباح والمساء والنوم والصلاة، والطعام والسفر والهم والمرض، مما ثبت عن النبي ﷺ، مع تخريج كل ذكر',
  repo: 'https://github.com/raaqimorg/wirdy',
} as const;

export const TAPS_PATH = '/adad.txt';

export const RAAQIM = {
  name: 'Raaqim',
  arabic: 'راقم',
  url: 'https://raaqim.org',
  about: 'Raaqim builds Arabic and Islamic digital projects.',
  github: 'https://github.com/raaqimorg',
  x: 'https://x.com/raaqimorg',
  handle: '@raaqimorg',
  email: 'contact@raaqim.org',
} as const;

const GUIDE_SECTIONS = {
  'sunan-al-jumuah': {
    heading: 'سنن الجمعة',
    title: 'سنن الجمعة',
    topics: 'في فضل يوم الجمعة والغسل والتبكير والخطبة والصلاة وسورة الكهف وساعة الإجابة',
    color: hexFromOklch(DEEP_LIGHTNESS, chromaOf(DEEP_LIGHTNESS), 115),
    after: 'al-mawasim-wa-al-hajj',
  },
  'al-tibb-al-nabawi': {
    heading: 'الطب النبوي',
    title: 'الطب النبوي',
    topics: 'في التداوي والعسل والحبة السوداء وماء زمزم والحجامة والرقية وحفظ الصحة',
    color: toneOf(80, OCCASION_IDS.length),
    after: 'al-marad-wa-al-ruqyah',
  },
} as const satisfies Readonly<
  Record<string, { readonly after: Occasion; readonly [key: string]: unknown }>
>;

export const GUIDES = Record.map(GUIDE_SECTIONS, (section, id) => ({
  ...section,
  path: `/${id}/`,
}));

export type Guide = keyof typeof GUIDES;

export const GUIDE_IDS: ReadonlyArray<Guide> = Record.keys(GUIDES);

export const isGuide = (id: string): id is Guide => GUIDE_IDS.some((guide) => guide === id);

export const SECTION_IDS: ReadonlyArray<Occasion | Guide> = OCCASION_IDS.flatMap((id) =>
  Array.prepend(
    GUIDE_IDS.filter((guide) => GUIDES[guide].after === id),
    id
  )
);
