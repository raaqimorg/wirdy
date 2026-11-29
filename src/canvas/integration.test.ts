import { describe, expect, it } from 'vitest';
import { canvas, CANVAS_ROUTES } from './integration';

const setUp = (flag: string | undefined) => {
  const patterns: Array<string> = [];
  const updates: Array<unknown> = [];
  const setup = canvas(flag).hooks['astro:config:setup'];
  void setup?.({
    injectRoute: ({ pattern }: { pattern: string }) => {
      patterns.push(pattern);
    },
    updateConfig: (update: unknown) => {
      updates.push(update);
    },
  } as never);
  return { patterns, updates };
};

const injectedBy = (flag: string | undefined) => setUp(flag).patterns;

describe('canvas', () => {
  it('injects no route without the flag', () => {
    expect(injectedBy(process.env['WIRDY_CANVAS_UNSET'])).toEqual([]);
  });

  it('injects no route when the flag is not 1', () => {
    expect(injectedBy('0')).toEqual([]);
  });

  it('injects the board and its frames with the flag', () => {
    expect(injectedBy('1')).toEqual(CANVAS_ROUTES.map(({ pattern }) => pattern));
  });

  it('hides the dev toolbar in the frames with the flag', () => {
    expect(setUp('1').updates).toEqual([{ devToolbar: { enabled: false } }]);
  });

  it('leaves the config alone without the flag', () => {
    expect(setUp('0').updates).toEqual([]);
  });

  it('keeps every route under /canvas', () => {
    expect(CANVAS_ROUTES.every(({ pattern }) => pattern.startsWith('/canvas'))).toBe(true);
  });
});
