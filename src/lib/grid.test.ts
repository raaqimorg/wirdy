import { describe, expect, it } from 'vitest';
import { shapesOf, type Screen, type Shape } from './grid';
import { OCCASION_IDS } from './occasions';
import { GUIDE_IDS } from './site';

const COUNTS = Array.from({ length: 39 }, (_, index) => index + 2);
const SCREENS: ReadonlyArray<Screen> = ['tablet', 'wide'];
const COLUMNS: Record<Screen, number> = { tablet: 2, wide: 4 };
const SECTIONS = OCCASION_IDS.length + GUIDE_IDS.length;

const spanOf = (shape: Shape, columns: number): readonly [number, number] =>
  ({
    one: [1, 1] as const,
    across: [2, 1] as const,
    down: [1, 2] as const,
    large: [2, 2] as const,
    row: [columns, 1] as const,
  })[shape];

const placed = (count: number, screen: Screen) => {
  const columns = COLUMNS[screen];
  const cells: number[][] = [];
  const taken = (row: number, column: number) => (cells[row]?.[column] ?? -1) !== -1;
  let row = 0;
  let column = 0;
  for (const [card, shape] of shapesOf(count, screen).entries()) {
    const [width, height] = spanOf(shape, columns);
    const fits = (top: number, start: number) =>
      start + width <= columns &&
      Array.from({ length: height }).every((_, down) =>
        Array.from({ length: width }).every((__, across) => !taken(top + down, start + across))
      );
    while (!fits(row, column)) {
      column += 1;
      if (column + width > columns) {
        row += 1;
        column = 0;
      }
    }
    for (let down = 0; down < height; down += 1) {
      cells[row + down] ??= Array.from({ length: columns }, () => -1);
      for (let across = 0; across < width; across += 1) cells[row + down]![column + across] = card;
    }
  }
  return cells;
};

describe('the shapes of a card grid', () => {
  it.each(SCREENS.flatMap((screen) => COUNTS.map((count) => [screen, count] as const)))(
    'gives each card a shape and leaves no hole, on a %s screen with %i cards',
    (screen, count) => {
      expect(shapesOf(count, screen)).toHaveLength(count);
      expect(placed(count, screen).flat()).not.toContain(-1);
    }
  );

  it.each(SCREENS.flatMap((screen) => COUNTS.map((count) => [screen, count] as const)))(
    'keeps the order of the cards, on a %s screen with %i cards',
    (screen, count) => {
      const firsts = [...new Set(placed(count, screen).flat())];
      expect(firsts).toEqual(firsts.toSorted((a, b) => a - b));
    }
  );

  it('opens with its largest card', () => {
    expect(shapesOf(SECTIONS, 'tablet')[0]).toBe('row');
    expect(shapesOf(SECTIONS, 'wide')[0]).toBe('large');
  });

  it('lets a card span two rows and two columns on a wide screen, on the home page', () => {
    const shapes = new Set(shapesOf(SECTIONS, 'wide'));
    expect([...shapes].toSorted()).toEqual(['across', 'down', 'large', 'one']);
  });

  it('lets a card span two rows on a tablet, on the home page', () => {
    expect(shapesOf(SECTIONS, 'tablet')).toContain('down');
  });
});
