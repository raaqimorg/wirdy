import { Array, Record } from 'effect';
import type { Group } from './groups';
import { hueAt, toneOf } from './tone';

const SECTIONS = {
  'al-sabah-wa-al-masa': {
    heading: 'الصباح والمساء',
    title: 'أذكار الصباح والمساء',
  },
  'jawami-al-dua': {
    heading: 'جوامع الدعاء',
    title: 'جوامع الدعاء',
  },
  'kull-waqt': {
    heading: 'كل وقت',
    title: 'أذكار كل وقت',
  },
  'al-adhan-wa-al-masjid': {
    heading: 'الأذان والمسجد',
    title: 'أذكار الأذان والمسجد',
  },
  'athna-al-salah': {
    heading: 'أثناء الصلاة',
    title: 'أذكار أثناء الصلاة',
  },
  'bad-al-salah': {
    heading: 'بعد الصلاة',
    title: 'أذكار بعد الصلاة',
  },
  'ind-al-istiqaz': {
    heading: 'عند الاستيقاظ',
    title: 'أذكار الاستيقاظ',
  },
  'ind-al-nawm': {
    heading: 'عند النوم',
    title: 'أذكار النوم',
  },
  'al-taam-wa-al-sharab': {
    heading: 'الطعام والشراب',
    title: 'أذكار الطعام والشراب',
  },
  'al-khuruj-wa-al-safar': {
    heading: 'الخروج والسفر',
    title: 'أذكار الخروج والسفر',
  },
  'al-bayt-wa-al-ahl': {
    heading: 'البيت والأهل',
    title: 'أذكار البيت والأهل',
  },
  'al-nas-wa-al-majalis': {
    heading: 'الناس والمجالس',
    title: 'أذكار الناس والمجالس',
  },
  'al-hamm-wa-al-ghadab': {
    heading: 'الهم والغضب',
    title: 'أذكار الهم والغضب',
  },
  'al-marad-wa-al-ruqyah': {
    heading: 'المرض والرقية',
    title: 'أذكار المرض والرقية',
  },
  'al-mawt-wa-al-janaiz': {
    heading: 'الموت والجنائز',
    title: 'أذكار الجنائز',
  },
  'al-matar-wa-al-rih': {
    heading: 'المطر والريح',
    title: 'أذكار المطر والريح',
  },
  'al-mawasim-wa-al-hajj': {
    heading: 'المواسم والحج',
    title: 'أذكار المواسم والحج',
  },
} as const;

export type Occasion = keyof typeof SECTIONS;

export type Section = {
  readonly id: Occasion;
  readonly path: string;
  readonly heading: string;
  readonly title: string;
  readonly color: string;
};

export const OCCASION_IDS: ReadonlyArray<Occasion> = Record.keys(SECTIONS);

export function sectionOf(id: Occasion): Section {
  return {
    id,
    path: `/${id}/`,
    ...SECTIONS[id],
    color: toneOf(hueAt(OCCASION_IDS.indexOf(id), OCCASION_IDS.length), OCCASION_IDS.length),
  };
}

export const OCCASIONS: ReadonlyArray<Section> = Array.map(OCCASION_IDS, sectionOf);

export const TIMELESS: ReadonlySet<Occasion> = new Set<Occasion>(['kull-waqt', 'jawami-al-dua']);

export const listed = (mode: 'both' | 'sabah' | 'masaa'): boolean => mode !== 'masaa';

export type Borrowed = {
  readonly from: Occasion;
  readonly slug: string;
  readonly group: Group;
};

export const BORROWED: {
  readonly [occasion in Occasion]?: {
    readonly first: ReadonlyArray<Borrowed>;
    readonly last: ReadonlyArray<Borrowed>;
  };
} = {
  'al-sabah-wa-al-masa': {
    first: [],
    last: [{ from: 'kull-waqt', slug: 'al-salat-al-ibrahimiyyah', group: 'الصلاة على النبي ﷺ' }],
  },
  'jawami-al-dua': {
    first: [{ from: 'kull-waqt', slug: 'afdal-al-dua', group: 'الحمد' }],
    last: [{ from: 'kull-waqt', slug: 'al-salat-al-ibrahimiyyah', group: 'الصلاة على النبي ﷺ' }],
  },
};
