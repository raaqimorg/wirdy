export type IconName =
  | 'alert'
  | 'back'
  | 'check'
  | 'chevron'
  | 'close'
  | 'copy'
  | 'erase'
  | 'link'
  | 'open'
  | 'out'
  | 'reset'
  | 'save'
  | 'search'
  | 'sections'
  | 'share';

type Icon = {
  readonly paths: ReadonlyArray<string>;
};

export const ICON_GRID = 24;

export const ICONS: Readonly<Record<IconName, Icon>> = {
  alert: { paths: ['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', 'M12 7.5v5', 'M12 16.25v.01'] },
  back: { paths: ['M9 5L16 12l-7 7'] },
  chevron: { paths: ['M5 9L12 16l7-7'] },
  check: { paths: ['M4 13l5 5L20 6'] },
  close: { paths: ['M6 6l12 12', 'M18 6L6 18'] },
  erase: {
    paths: ['M14 4l6 6-9 9-6-6z', 'M8.5 9.5l6 6', 'M13 20h7'],
  },
  search: {
    paths: ['M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z', 'M20 20l-4-4'],
  },
  sections: {
    paths: [
      'M5.5 4h3A1.5 1.5 0 0 1 10 5.5v3A1.5 1.5 0 0 1 8.5 10h-3A1.5 1.5 0 0 1 4 8.5v-3A1.5 1.5 0 0 1 5.5 4z',
      'M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 14 8.5v-3A1.5 1.5 0 0 1 15.5 4z',
      'M5.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3A1.5 1.5 0 0 1 5.5 14z',
      'M15.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5z',
    ],
  },
  out: { paths: ['M19 19l-14-14M5 16V5H16'] },
  copy: { paths: ['M9 9h11v11H9z', 'M15 5V4H4v11h1'] },
  open: { paths: ['M15 5L8 12l7 7'] },
  share: { paths: ['M12 14V4M8 8l4-4 4 4M4 12v8h16v-8'] },
  link: {
    paths: [
      'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1',
      'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    ],
  },
  reset: { paths: ['M4 12a8 8 0 1 0 8-8 8.6 8.6 0 0 0-6 2.4L4 8.5', 'M4 4v4.5h4.5'] },
  save: { paths: ['M12 4v10M8 10l4 4 4-4M4 15v5h16v-5'] },
};
