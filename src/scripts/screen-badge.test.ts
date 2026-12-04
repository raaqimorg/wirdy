import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const BADGE = readFileSync('src/scripts/screen-badge.js', 'utf8');
const STYLELINT = JSON.parse(readFileSync('.stylelintrc.json', 'utf8')) as {
  readonly rules: {
    readonly 'media-feature-name-value-allowed-list': Readonly<
      Record<string, ReadonlyArray<string>>
    >;
  };
};
const ALLOWED = STYLELINT.rules['media-feature-name-value-allowed-list'];

const valuesOf = (feature: string) =>
  [...BADGE.matchAll(new RegExp(`\\(${feature}: ([\\d.]+rem)\\)`, 'gu'))].map(([, value]) => value);

describe('screen badge', () => {
  it('names a width at each breakpoint the stylesheets may use', () => {
    expect(new Set(valuesOf('min-width'))).toEqual(new Set(ALLOWED['min-width']));
  });

  it('names the short screen at the height the top of a page shrinks', () => {
    const shrinks = readFileSync('src/styles/components/banner.css', 'utf8');
    for (const height of valuesOf('max-height'))
      expect(shrinks).toContain(`(max-height: ${height})`);
    expect(valuesOf('max-height')).toHaveLength(1);
  });
});
