import { Array, Record } from 'effect';
import { hueAt, toneOf } from './tone';

const SECTIONS = {
  'sabah-masaa': {
    path: '/al-sabah-wa-al-masa/',
    heading: 'الصباح والمساء',
    title: 'أذكار الصباح والمساء',
  },
  masjid: {
    path: '/al-adhan-wa-al-masjid/',
    heading: 'الأذان والمسجد',
    title: 'أذكار الأذان والمسجد',
  },
  'fi-al-salah': {
    path: '/athna-al-salah/',
    heading: 'أثناء الصلاة',
    title: 'أذكار أثناء الصلاة',
  },
  salah: {
    path: '/bad-al-salah/',
    heading: 'بعد الصلاة',
    title: 'أذكار بعد الصلاة',
  },
  nawm: {
    path: '/ind-al-nawm/',
    heading: 'عند النوم',
    title: 'أذكار النوم',
  },
  istiqaz: {
    path: '/ind-al-istiqaz/',
    heading: 'عند الاستيقاظ',
    title: 'أذكار الاستيقاظ',
  },
  mutlaq: {
    path: '/kull-waqt/',
    heading: 'كل وقت',
    title: 'أذكار كل وقت',
  },
  'jawami-al-dua': {
    path: '/jawami-al-dua/',
    heading: 'جوامع الدعاء',
    title: 'جوامع الدعاء',
  },
  mawasim: {
    path: '/al-mawasim-wa-al-hajj/',
    heading: 'المواسم والحج',
    title: 'أذكار المواسم والحج',
  },
  taam: {
    path: '/al-taam-wa-al-sharab/',
    heading: 'الطعام والشراب',
    title: 'أذكار الطعام والشراب',
  },
  bayt: {
    path: '/al-bayt-wa-al-ahl/',
    heading: 'البيت والأهل',
    title: 'أذكار البيت والأهل',
  },
  safar: {
    path: '/al-khuruj-wa-al-safar/',
    heading: 'الخروج والسفر',
    title: 'أذكار الخروج والسفر',
  },
  nas: {
    path: '/al-nas-wa-al-majalis/',
    heading: 'الناس والمجالس',
    title: 'أذكار الناس والمجالس',
  },
  hamm: {
    path: '/al-hamm-wa-al-ghadab/',
    heading: 'الهم والغضب',
    title: 'أذكار الهم والغضب',
  },
  marad: {
    path: '/al-marad-wa-al-ruqyah/',
    heading: 'المرض والرقية',
    title: 'أذكار المرض والرقية',
  },
  janaiz: {
    path: '/al-mawt-wa-al-janaiz/',
    heading: 'الموت والجنائز',
    title: 'أذكار الجنائز',
  },
  matar: {
    path: '/al-matar-wa-al-rih/',
    heading: 'المطر والريح',
    title: 'أذكار المطر والريح',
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

export const OCCASIONS: ReadonlyArray<Section> = Array.map(OCCASION_IDS, (id, index) => ({
  id,
  ...SECTIONS[id],
  color: toneOf(hueAt(index, OCCASION_IDS.length), OCCASION_IDS.length),
}));

export function sectionOf(id: Occasion): Section {
  return {
    id,
    ...SECTIONS[id],
    color: toneOf(hueAt(OCCASION_IDS.indexOf(id), OCCASION_IDS.length), OCCASION_IDS.length),
  };
}

export const TIMELESS: ReadonlySet<Occasion> = new Set<Occasion>(['mutlaq', 'jawami-al-dua']);

export const listed = (mode: 'both' | 'sabah' | 'masaa'): boolean => mode !== 'masaa';
