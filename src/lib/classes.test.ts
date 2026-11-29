import { describe, expect, it } from 'vitest';
import { classMapOf, classNamesOf } from './classes';

describe('classNamesOf', () => {
  it('lists each class a stylesheet selects once, in order', () => {
    const css = [
      '.entry__text { color: var(--color-ink); }',
      '.entry:has(.entry__more[open]) .entry__text { opacity: 0; }',
    ].join('\n');
    expect(classNamesOf(css)).toEqual(['entry', 'entry__more', 'entry__text']);
  });

  it('reads no class from a keyframe, a comment, or a number', () => {
    const css = [
      '/* .entry__old */',
      '.icon { transform: scale(0.6); }',
      '@keyframes icon-swap {',
      '  from {',
      '    opacity: 0.5;',
      '  }',
      '}',
    ].join('\n');
    expect(classNamesOf(css)).toEqual(['icon']);
  });
});

describe('classMapOf', () => {
  it('maps each class to itself, quoting a name that is no identifier', () => {
    expect(classMapOf(['entry-list', 'entry__text'])).toBe(
      [
        'export const classes = {',
        "  'entry-list': 'entry-list',",
        "  entry__text: 'entry__text',",
        '} as const;',
        '',
      ].join('\n')
    );
  });
});
