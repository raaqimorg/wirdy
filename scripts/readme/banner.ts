import { join } from 'node:path';
import { Console, Effect, FileSystem } from 'effect';
import sharp from 'sharp';
import { BANNER_PAPERS, bannerFile, bannerInks, type BannerPaper } from '../../src/lib/banner.ts';
import { markSvg } from '../../src/lib/mark.ts';
import { SITE } from '../../src/lib/site.ts';
import { screenshot } from '../chromium.ts';
import { plexArabic, root } from '../opengraph/shared.ts';
import { run } from '../run.ts';

const WIDTH = 1280;
const HEIGHT = 640;
const README = join(root, 'README.md');

const htmlOf = (paper: BannerPaper) => {
  const { ink } = bannerInks(paper);
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
${plexArabic(500)}
${plexArabic(700)}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:transparent}
body{display:flex;align-items:center;justify-content:center;column-gap:48px;padding-block-end:96px;font-family:"Plex",sans-serif}
.mark{width:136px;height:136px;margin-block-end:56px}
.mark svg{display:block;width:100%;height:100%}
.word{font-size:280px;font-weight:700;line-height:1;color:${ink}}
</style></head><body>
<div class="mark">${markSvg()}</div>
<p class="word">${SITE.name}</p>
</body></html>`;
};

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const temp = yield* fs.makeTempDirectory({ prefix: 'wirdy-banner-' });
  const wanted = new Set(BANNER_PAPERS.map((paper) => bannerFile(paper)));
  for (const file of yield* fs.readDirectory(join(root, '.github'))) {
    const path = `.github/${file}`;
    if (file.startsWith('readme_banner_') && !wanted.has(path)) yield* fs.remove(join(root, path));
  }
  let readme = yield* fs.readFileString(README);
  for (const paper of BANNER_PAPERS) {
    const file = bannerFile(paper);
    const png = join(temp, `${paper}.png`);
    yield* screenshot({
      html: htmlOf(paper),
      width: WIDTH,
      height: HEIGHT,
      scale: 2,
      out: png,
      transparent: true,
    });
    yield* Effect.promise(() =>
      sharp(png).webp({ quality: 90, alphaQuality: 100 }).toFile(join(root, file))
    );
    readme = readme.replaceAll(
      new RegExp(`\\.github/readme_banner_${paper}mode-[0-9a-f]{8}\\.webp`, 'gu'),
      file
    );
    yield* Console.log(file);
  }
  yield* fs.writeFileString(README, readme);
});

run(program);
