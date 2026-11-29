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
  const canonical = canonicalPathsOf([
    { path: '/al-sabah-wa-al-masa/ayat-al-kursi/', headline: 'آية الكرسي' },
    { path: '/bad-al-salah/ayat-al-kursi/', headline: 'آية الكرسي' },
    { path: '/ind-al-nawm/ayat-al-kursi/', headline: 'آية الكرسي' },
    { path: '/ind-al-nawm/bismika-allahumma-amutu-wa-ahya/', headline: 'باسمك اللهم أموت وأحيا' },
  ]);

  it('is the first page in site order that shares its headline', () => {
    expect(canonical.get('/al-sabah-wa-al-masa/ayat-al-kursi/')).toBe(
      '/al-sabah-wa-al-masa/ayat-al-kursi/'
    );
    expect(canonical.get('/bad-al-salah/ayat-al-kursi/')).toBe(
      '/al-sabah-wa-al-masa/ayat-al-kursi/'
    );
    expect(canonical.get('/ind-al-nawm/ayat-al-kursi/')).toBe(
      '/al-sabah-wa-al-masa/ayat-al-kursi/'
    );
  });

  it('is the page itself when no other page shares its headline', () => {
    expect(canonical.get('/ind-al-nawm/bismika-allahumma-amutu-wa-ahya/')).toBe(
      '/ind-al-nawm/bismika-allahumma-amutu-wa-ahya/'
    );
  });
});
