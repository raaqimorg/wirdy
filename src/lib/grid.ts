export type Shape = 'one' | 'across' | 'down' | 'large';

export type Screen = 'tablet' | 'wide';

type Band = ReadonlyArray<Shape>;

const BANDS: Record<Screen, ReadonlyArray<Band>> = {
  tablet: [
    ['large', 'one', 'one'],
    ['one', 'down', 'one', 'one', 'one'],
    ['across', 'one', 'one', 'across'],
    ['one', 'large', 'one'],
    ['down', 'one', 'one', 'across'],
  ],
  wide: [
    ['large', 'one', 'one', 'one', 'one'],
    ['across', 'one', 'down', 'one', 'across'],
    ['one', 'one', 'large', 'one', 'one'],
    ['one', 'one', 'one', 'one'],
  ],
};

const CLOSINGS: Record<Screen, Readonly<Record<number, Band>>> = {
  tablet: {
    2: ['across', 'one'],
    3: ['one', 'one', 'one'],
    4: ['down', 'one', 'one', 'across'],
    5: ['one', 'down', 'one', 'one', 'one'],
    6: ['one', 'one', 'one', 'one', 'one', 'one'],
  },
  wide: {
    2: ['across', 'across'],
    3: ['across', 'one', 'one'],
    4: ['one', 'one', 'one', 'one'],
    5: ['across', 'one', 'one', 'across', 'across'],
    6: ['down', 'one', 'one', 'down', 'one', 'one'],
  },
};

export const shapesOf = (count: number, screen: Screen): ReadonlyArray<Shape> => {
  const bands = BANDS[screen];
  const closings = CLOSINGS[screen];
  const placed: Band[] = [];
  let left = count;
  for (let index = 0; left > 0; index += 1) {
    const band = bands[index % bands.length] ?? [];
    if (band.length <= left) {
      placed.push(band);
      left -= band.length;
    } else {
      const last = closings[left] ? [] : (placed.pop() ?? []);
      const cards = left + last.length;
      placed.push(closings[cards] ?? Array.from({ length: cards }, (): Shape => 'one'));
      left = 0;
    }
  }
  return placed.flat();
};
