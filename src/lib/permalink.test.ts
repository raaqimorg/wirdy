import { Effect } from 'effect';
import { describe, expect, it } from 'vitest';
import {
  canonicalPathsOf,
  dhikrAnchor,
  dhikrPath,
  hadithAnchor,
  hadithPath,
  slugOf,
} from './permalink';

describe('slugOf', () => {
  it('drops the folder and the order, so a reorder keeps the link', () => {
    expect(slugOf('ind-al-nawm/02-ayat-al-kursi')).toBe('ayat-al-kursi');
    expect(slugOf('ind-al-nawm/14-ayat-al-kursi')).toBe('ayat-al-kursi');
  });

  it('keeps a number that is not the order', () => {
    expect(slugOf('bad-al-salah/05-tasbih-33')).toBe('tasbih-33');
  });
});

describe('the links of a dhikr', () => {
  it('has its own page', () => {
    expect(dhikrPath('ind-al-nawm', 'ayat-al-kursi')).toBe('/ind-al-nawm/ayat-al-kursi/');
  });

  it('has its place in the occasion page', () => {
    expect(dhikrAnchor('ind-al-nawm', 'ayat-al-kursi')).toBe('/ind-al-nawm/#ayat-al-kursi');
  });
});

describe('the links of a hadith of الطب النبوي', () => {
  it('has its own page under the section', () => {
    expect(hadithPath('al-tibb-al-nabawi', 'tadawaw')).toBe('/al-tibb-al-nabawi/tadawaw/');
  });

  it('has its place in the section page', () => {
    expect(hadithAnchor('al-tibb-al-nabawi', 'tadawaw')).toBe('/al-tibb-al-nabawi/#tadawaw');
  });
});

describe('the canonical page of a dhikr', () => {
  const kursi = [
    { path: '/al-sabah-wa-al-masa/ayat-al-kursi/', headline: 'آية الكرسي' },
    { path: '/bad-al-salah/ayat-al-kursi/', headline: 'آية الكرسي' },
    { path: '/ind-al-nawm/ayat-al-kursi/', headline: 'آية الكرسي' },
  ];
  const alone = {
    path: '/ind-al-nawm/bismika-allahumma-amutu-wa-ahya/',
    headline: 'باسمك اللهم أموت وأحيا',
  };
  const canonicalOf = (pages: typeof kursi, named: ReadonlyArray<string>) =>
    Effect.runSync(canonicalPathsOf(pages, named));

  it('is the page named for a shared headline, wherever its section sits', () => {
    const named = ['/bad-al-salah/ayat-al-kursi/'];
    for (const pages of [[...kursi, alone], [alone, ...kursi].toReversed()]) {
      const canonical = canonicalOf(pages, named);
      for (const { path } of kursi)
        expect(canonical.get(path)).toBe('/bad-al-salah/ayat-al-kursi/');
    }
  });

  it('is the page itself when no other page shares its headline', () => {
    expect(canonicalOf([...kursi, alone], [kursi[0]!.path]).get(alone.path)).toBe(alone.path);
  });

  it('fails a shared headline with no page named, or with two', () => {
    expect(() => canonicalOf(kursi, [])).toThrow('name exactly one of them in CANONICAL_PAGES');
    expect(() => canonicalOf(kursi, [kursi[0]!.path, kursi[1]!.path])).toThrow(
      'name exactly one of them in CANONICAL_PAGES'
    );
  });

  it('fails a named page whose headline no other page shares', () => {
    expect(() => canonicalOf([...kursi, alone], [kursi[0]!.path, alone.path])).toThrow(
      'shares its headline with no other page'
    );
  });
});
