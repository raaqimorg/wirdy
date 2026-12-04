import { NodeServices } from '@effect/platform-node';
import type { APIRoute } from 'astro';
import { Effect, Option } from 'effect';
import { OCCASIONS } from '../lib/occasions';
import { adhkarCanonicals, adhkarOf, hadithsOf } from '../lib/collection';
import { dhikrPath, hadithPath, slugOf } from '../lib/permalink';
import { lastRevisionOf, readRevisions } from '../lib/revisions';
import { GUIDE_IDS, GUIDES } from '../lib/site';

type Listed = { readonly path: string; readonly files: ReadonlyArray<string> };

const sitemap = (site: URL | undefined) =>
  Effect.map(
    Effect.all([
      adhkarCanonicals,
      Effect.forEach(OCCASIONS, (occasion) =>
        Effect.map(adhkarOf(occasion.id), (entries) => ({ occasion, entries }))
      ),
      Effect.forEach(GUIDE_IDS, (guide) =>
        Effect.map(hadithsOf(guide), (entries) => ({ guide, entries }))
      ),
      readRevisions,
    ]),
    ([canonicals, occasions, guides, revisions]) => {
      const sections: ReadonlyArray<Listed> = [
        ...occasions.map(({ occasion, entries }) => ({
          path: occasion.path,
          files: entries.map(({ id }) => `content/adhkar/${id}.md`),
        })),
        ...guides.map(({ guide, entries }) => ({
          path: GUIDES[guide].path,
          files: entries.map(({ id }) => `content/${guide}/${id}.md`),
        })),
      ];
      const pages: ReadonlyArray<Listed> = [
        { path: '/', files: sections.flatMap(({ files }) => files) },
        ...sections,
        ...occasions.flatMap(({ occasion, entries }) =>
          entries.flatMap(({ id }) => {
            const path = dhikrPath(occasion.id, slugOf(id));
            return canonicals.get(path) === path
              ? [{ path, files: [`content/adhkar/${id}.md`] }]
              : [];
          })
        ),
        ...guides.flatMap(({ guide, entries }) =>
          entries.map(({ id }) => ({
            path: hadithPath(guide, slugOf(id)),
            files: [`content/${guide}/${id}.md`],
          }))
        ),
      ];
      const urls = pages
        .map(({ path, files }) =>
          [
            '  <url>',
            `    <loc>${new URL(path, site).href}</loc>`,
            ...Option.toArray(
              Option.map(
                lastRevisionOf(revisions, files),
                (date) => `    <lastmod>${date}</lastmod>`
              )
            ),
            '  </url>',
          ].join('\n')
        )
        .join('\n');
      return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
    }
  ).pipe(Effect.provide(NodeServices.layer));

export const GET: APIRoute = async ({ site }) =>
  new Response(await Effect.runPromise(sitemap(site)), {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
