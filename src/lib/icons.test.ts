import { describe, expect, it } from 'vitest';
import { ICON_GRID, ICONS, type IconName } from './icons';

const MARGIN = 4;
const LIVE = { min: MARGIN, max: ICON_GRID - MARGIN };
const TOOLS: ReadonlyArray<IconName> = [
  'copy',
  'erase',
  'link',
  'save',
  'search',
  'sections',
  'share',
];
const FULL: ReadonlyArray<IconName> = ['copy', 'save', 'sections', 'share'];
const ARITY: Readonly<Record<string, number>> = {
  m: 2,
  l: 2,
  h: 1,
  v: 1,
  c: 6,
  s: 4,
  q: 4,
  t: 2,
  a: 7,
  z: 0,
};

function pathPoints(d: string): { x: number; y: number }[] {
  const commands = d.match(/[a-z][^a-z]*/giu) ?? [];
  let x = 0;
  let y = 0;
  return commands.flatMap((command) => {
    const letter = command[0]!;
    const kind = letter.toLowerCase();
    const relative = letter === kind;
    const numbers = (command.slice(1).match(/-?(?:\d+\.?\d*|\.\d+)/gu) ?? []).map(Number);
    const arity = ARITY[kind]!;
    if (arity === 0) return [];
    const points: { x: number; y: number }[] = [];
    for (let at = 0; at + arity <= numbers.length; at += arity) {
      const step = numbers.slice(at, at + arity);
      if (kind === 'h') x = (relative ? x : 0) + step[0]!;
      else if (kind === 'v') y = (relative ? y : 0) + step[0]!;
      else {
        const [dx, dy] = step.slice(-2) as [number, number];
        x = (relative ? x : 0) + dx;
        y = (relative ? y : 0) + dy;
      }
      points.push({ x, y });
    }
    return points;
  });
}

const pointsOf = (name: IconName) => ICONS[name].paths.flatMap(pathPoints);
const spanOf = (values: number[]) => [Math.min(...values), Math.max(...values)];

describe('ICONS', () => {
  it.each(TOOLS)(
    'keeps every point of %s inside the 16 units in the middle of the grid',
    (name) => {
      const outside = pointsOf(name).filter(
        ({ x, y }) => x < LIVE.min || x > LIVE.max || y < LIVE.min || y > LIVE.max
      );
      expect(outside).toEqual([]);
    }
  );

  it.each(FULL)('draws %s across all 16 units, wide and tall', (name) => {
    const points = pointsOf(name);
    expect(spanOf(points.map(({ x }) => x))).toEqual([LIVE.min, LIVE.max]);
    expect(spanOf(points.map(({ y }) => y))).toEqual([LIVE.min, LIVE.max]);
  });
});
