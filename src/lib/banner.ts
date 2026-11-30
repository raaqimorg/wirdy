import { createHash } from 'node:crypto';
import { markSvg } from './mark';
import { PALETTE } from './palette';
import { SITE } from './site';

const BANNER_TEMPLATE = 1;

export const BANNER_PAPERS = ['light', 'dark'] as const;

export type BannerPaper = (typeof BANNER_PAPERS)[number];

export function bannerInks(paper: BannerPaper): { readonly ink: string } {
  return { ink: paper === 'light' ? PALETTE.ink : PALETTE.inkDark };
}

export function bannerFile(paper: BannerPaper): string {
  const print = createHash('sha256')
    .update(JSON.stringify([BANNER_TEMPLATE, paper, SITE.name, markSvg(), bannerInks(paper)]))
    .digest('hex')
    .slice(0, 8);
  return `.github/readme_banner_${paper}mode-${print}.webp`;
}
