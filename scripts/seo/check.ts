import { Console, Data, Effect, FileSystem, Path } from 'effect';
import { run } from '../run.ts';
import { OCCASIONS } from '../../src/lib/occasions.ts';
import { GUIDE_IDS, GUIDES } from '../../src/lib/site.ts';
import { factsOf, pathOf, reportOf, sitemapPaths, type Section } from './facts.ts';

const DIST = 'dist';

class SearchFaceBroken extends Data.TaggedError('SearchFaceBroken')<{
  readonly message: string;
}> {}

const SECTIONS: ReadonlyArray<Section> = [
  ...OCCASIONS.map(({ path, heading, title }) => ({ path, names: [heading, title] })),
  ...GUIDE_IDS.map((id) => ({ path: GUIDES[id].path, names: [GUIDES[id].heading] })),
];

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const files = (yield* fs.readDirectory(DIST, { recursive: true })).filter(
    (file) => file === 'index.html' || file.endsWith('/index.html')
  );
  const pages = yield* Effect.forEach(files, (file) =>
    Effect.map(fs.readFileString(path.join(DIST, file)), (html) => factsOf(pathOf(file), html))
  );
  const indexed = sitemapPaths(yield* fs.readFileString(path.join(DIST, 'sitemap.xml')));
  const report = reportOf(pages, indexed, SECTIONS);
  yield* Console.log(
    `[seo] ${String(pages.length)} pages built, ${String(report.indexed)} in the sitemap, ${String(report.entries)} of them a dhikr or a hadith`
  );
  for (const problem of report.problems) yield* Console.error(`[seo] ${problem}`);
  if (report.problems.length > 0) {
    return yield* new SearchFaceBroken({
      message: `${String(report.problems.length)} pages break the search face`,
    });
  }
  yield* Console.log('[seo] every indexed page has its own face');
});

run(program);
