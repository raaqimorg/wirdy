import { describe, expect, it } from 'vitest';
import { BANNER_PAPERS, bannerFile, bannerInks } from './banner';
import { PALETTE } from './palette';

describe('bannerFile', () => {
  it('names each paper apart, in .github', () => {
    const [light, dark] = BANNER_PAPERS.map((paper) => bannerFile(paper));
    expect(light).toMatch(/^\.github\/readme_banner_lightmode-[0-9a-f]{8}\.webp$/u);
    expect(dark).toMatch(/^\.github\/readme_banner_darkmode-[0-9a-f]{8}\.webp$/u);
    expect(light).not.toBe(dark);
  });
});

describe('bannerInks', () => {
  it('sets the name in the ink of each paper', () => {
    expect(bannerInks('light').ink).toBe(PALETTE.ink);
    expect(bannerInks('dark').ink).toBe(PALETTE.inkDark);
  });
});
