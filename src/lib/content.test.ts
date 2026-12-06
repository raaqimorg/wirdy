import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { Effect, Exit } from 'effect';
import matter from 'gray-matter';
import { describe, expect, it } from 'vitest';
import { cardFile, cardOf as cardEffect, hadithCardOf } from './card';
import GRADERS from './graders.json';
import { GROUP_SLUGS, GROUPS } from './groups';
import { OCCASION_IDS, OCCASIONS } from './occasions';
import { dhikrPath, hadithPath, slugOf } from './permalink';
import permalinks from './permalinks.json';
import { decodeDhikr, decodeHadith, QURAN_TAGS, TAG_LIMIT, type Dhikr } from './schema';
import TAGS from './tags.json';
import { GUIDE_IDS, GUIDES, type Guide } from './site';
import { phrasesOf as phrasesEffect } from './phrases';
import { FORMATS, posterFile, postersOf, themesOf } from './poster';
import { fullTitle } from './title';
import { parseVariants as variantsEffect } from './variants';

const cardOf = (data: Dhikr, body: string) => Effect.runSync(cardEffect(data, body));
const phrasesOf = (text: string, counts: ReadonlyArray<number>) =>
  Effect.runSync(phrasesEffect(text, counts));
const parseVariants = (text: string) => Effect.runSync(variantsEffect(text));
const issuesOf = <A, E>(decoded: Effect.Effect<A, E>) => {
  const exit = Effect.runSyncExit(decoded);
  return Exit.isSuccess(exit) ? undefined : String(exit.cause);
};

const ROOT = join(process.cwd(), 'content/adhkar');
const HEADLINE_LENGTH = 66;
const bare = (words: string) => words.replace(/^(في|عند) /u, '');

const entries = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.md'))
  .toSorted()
  .map((path) => {
    const file = matter(readFileSync(join(ROOT, path), 'utf8'));
    return {
      path,
      raw: file.data,
      body: file.content,
      data: Effect.runSync(decodeDhikr(path, file.data)),
    };
  });

const hadiths = GUIDE_IDS.flatMap((guide) => {
  const folder = join(process.cwd(), 'content', guide);
  return readdirSync(folder, { encoding: 'utf8' })
    .filter((path) => path.endsWith('.md'))
    .toSorted()
    .map((path) => {
      const file = matter(readFileSync(join(folder, path), 'utf8'));
      return {
        guide,
        path,
        raw: file.data,
        body: file.content,
        data: Effect.runSync(decodeHadith(path, file.data)),
      };
    });
});

const hadithsOf = (guide: Guide) => hadiths.filter((hadith) => hadith.guide === guide);
const textsOf = (headline: string) =>
  new Set(
    entries
      .filter(({ data }) => data.headline === headline)
      .map(({ body }) => body.trim().replaceAll(/[ً-ْٰ]/gu, ''))
  );

const quran = entries.filter((entry) => entry.data.quran);
const prose = entries.filter((entry) => !entry.data.quran);
const outsideMorningAndEvening = entries.filter(
  (entry) => entry.data.occasion !== 'al-sabah-wa-al-masa'
);
const oneTimeOnly = entries.filter((entry) => entry.data.mode !== 'both');

const byOccasion = (occasion: Dhikr['occasion']) =>
  entries.filter((entry) => entry.data.occasion === occasion);

describe('the adhkar collection', () => {
  it.each(OCCASION_IDS)('has at least one dhikr in %s', (occasion) => {
    expect(byOccasion(occasion).length).toBeGreaterThan(0);
  });

  it.each(OCCASION_IDS)('gives each dhikr in %s its own order', (occasion) => {
    const orders = byOccasion(occasion).map((entry) => entry.data.order);
    expect(new Set(orders).size).toBe(orders.length);
  });
});

describe('the group links', () => {
  const groups = new Set([
    ...entries.flatMap(({ data }) => data.group ?? []),
    ...hadiths.map(({ data }) => data.group),
  ]);

  it('are lowercase Latin words joined by hyphens', () => {
    for (const slug of Object.values(GROUP_SLUGS)) expect(slug).toMatch(/^[a-z][a-z0-9-]*$/u);
  });

  it('name no group that the content does not have', () => {
    expect(GROUPS.filter((group) => !groups.has(group))).toEqual([]);
  });

  it.each(OCCASION_IDS)('are unique in %s, and never the slug of one of its adhkar', (occasion) => {
    const onPage = byOccasion(occasion);
    const slugs = [...new Set(onPage.flatMap(({ data }) => data.group ?? []))].map(
      (group) => GROUP_SLUGS[group]
    );
    expect(new Set(slugs).size).toBe(slugs.length);
    const adhkar = new Set(onPage.map(({ path }) => slugOf(path.replace(/\.md$/u, ''))));
    expect(slugs.filter((slug) => adhkar.has(slug))).toEqual([]);
  });
});

describe('the adhkar said more than once in الصباح والمساء', () => {
  const page = byOccasion('al-sabah-wa-al-masa').toSorted(
    (one, other) => one.data.order - other.data.order
  );
  const counted = page.filter(({ data }) => data.count > 1 || data.counts !== undefined);

  it('close the page in «ما يكرر», and nothing else is in it', () => {
    expect(counted.length).toBeGreaterThan(0);
    expect(page.slice(-counted.length)).toEqual(counted);
    expect(page.filter(({ data }) => data.group === 'ما يكرر')).toEqual(counted);
  });

  it('go from the fewest repetitions to the most', () => {
    const counts = counted.map(({ data }) => data.count);
    expect(counts).toEqual(counts.toSorted((one, other) => one - other));
  });
});

describe.each(entries)('$path', ({ path, raw, body, data }) => {
  it('has valid frontmatter', () => {
    expect(issuesOf(decodeDhikr(path, raw))).toBeUndefined();
  });

  it('sits under a group', () => {
    expect(data.group).toBeTruthy();
  });

  it('gives its whole virtue, with nothing cut out', () => {
    expect(data.fadl ?? '').not.toContain('…');
  });

  it('names its file as its link, in lowercase Latin words after its order', () => {
    expect(path).toMatch(/^[a-z-]+\/\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.md$/u);
  });

  it('has a text', () => {
    expect(body.trim().length).toBeGreaterThan(0);
  });

  it('has well-formed variant markers', () => {
    expect(() => parseVariants(body)).not.toThrow();
  });

  it('keeps its text on lines without stray spaces', () => {
    expect(
      body
        .trim()
        .split('\n')
        .filter((line) => line !== line.trim())
    ).toEqual([]);
  });
});

describe.each(outsideMorningAndEvening)(
  '$path, outside the morning and evening',
  ({ body, data }) => {
    it('uses no morning and evening markers', () => {
      expect(parseVariants(body).some((segment) => segment.type === 'variant')).toBe(false);
    });

    it('belongs to both times', () => {
      expect(data.mode).toBe('both');
    });
  }
);

describe.each(oneTimeOnly)('$path, for one time only', ({ body }) => {
  it('uses no morning and evening markers', () => {
    expect(parseVariants(body).some((segment) => segment.type === 'variant')).toBe(false);
  });
});

describe.each(entries.filter((entry) => entry.data.counts))(
  '$path, with a count for each phrase',
  ({ body, data }) => {
    it('has one count for each phrase, and no count of the whole', () => {
      expect(phrasesOf(body.trim(), data.counts!)).toHaveLength(data.counts!.length);
      expect(data.count).toBe(1);
    });
  }
);

describe('the alternative forms', () => {
  const forms = entries.filter((entry) => entry.data.form);

  it('are numbered from one, in the order of the page', () => {
    const numbers = forms
      .toSorted((a, b) => a.data.order - b.data.order)
      .map(({ data }) => data.form!);
    expect([...new Set(numbers)]).toEqual([1, 2, 3, 4]);
    expect(numbers).toEqual(numbers.toSorted((a, b) => a - b));
  });

  it('sit under a group heading', () => {
    expect(forms.filter(({ data }) => data.group === undefined)).toEqual([]);
  });
});

describe.each(quran)('$path, as قرآن', ({ body }) => {
  it('spells آ the Uthmanic way', () => {
    expect(body).not.toContain('آ');
  });

  it('opens no سورة with the بسملة', () => {
    expect(body).not.toMatch(/^بِسْمِ ٱللَّهِ/mu);
  });
});

describe.each(prose)('$path, as a hadith text', ({ body, data }) => {
  it('keeps to one paragraph', () => {
    expect(body.trim()).not.toMatch(/\n\s*\n/u);
  });

  it('shows its whole text', () => {
    expect(data.ayat).toBe('all');
  });

  it('numbers no آية', () => {
    expect(data.from).toBeUndefined();
  });
});

it('reads every file under the adhkar folder', () => {
  const files = readdirSync(ROOT, { recursive: true, encoding: 'utf8' }).filter((path) =>
    path.endsWith('.md')
  );
  expect(entries.map((entry) => relative(ROOT, join(ROOT, entry.path)))).toEqual(files.toSorted());
});

describe.each(GUIDE_IDS)('the hadiths of %s', (guide) => {
  it('number at least one', () => {
    expect(hadithsOf(guide).length).toBeGreaterThan(0);
  });

  it('each have their own order', () => {
    const orders = hadithsOf(guide).map(({ data }) => data.order);
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('each have their own title', () => {
    const titles = hadithsOf(guide).map(({ data }) => data.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('have group slugs that no hadith there has', () => {
    const slugs = [...new Set(hadithsOf(guide).map(({ data }) => GROUP_SLUGS[data.group]))];
    const own = new Set(hadithsOf(guide).map(({ path }) => slugOf(path.replace(/\.md$/u, ''))));
    expect(slugs.filter((slug) => own.has(slug))).toEqual([]);
  });
});

const siteOf = (link: string) => new URL(link).hostname;
const SAHIHAYN_AND_ALBANI: ReadonlySet<string> = new Set(['البخاري', 'مسلم', 'الألباني']);
const EARLY: ReadonlySet<string> = new Set(
  GRADERS.filter((grader) => grader.died < 1301 && !('counted' in grader)).map(({ name }) => name)
);
const UNCOUNTED: ReadonlySet<string> = new Set(
  GRADERS.filter((grader) => 'counted' in grader && !grader.counted).map(({ name }) => name)
);

describe.each(hadiths)('$guide/$path', ({ path, raw, body, data }) => {
  it('has valid frontmatter', () => {
    expect(issuesOf(decodeHadith(path, raw))).toBeUndefined();
  });

  it('names its file as its link, in lowercase Latin words after its order', () => {
    expect(path).toMatch(/^\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.md$/u);
  });

  it('rests on dorar.net, or on two other sites that agree', () => {
    const { url, also } = data.takhrij;
    if (siteOf(url) === 'dorar.net') return;
    expect(also).toBeDefined();
    expect(siteOf(also!)).not.toBe(siteOf(url));
  });

  it('has a text on one line', () => {
    expect(body.trim().length).toBeGreaterThan(0);
    expect(body.trim()).not.toContain('\n');
  });

  it('rests beyond the two Sahihs and al-Albani on two explicit graders, one of them early, all counted', () => {
    const graders = [data.takhrij.grader, ...(data.rulings ?? []).map(({ grader }) => grader)];
    expect(graders.filter((grader) => UNCOUNTED.has(grader))).toEqual([]);
    if (SAHIHAYN_AND_ALBANI.has(data.takhrij.grader)) return;
    expect(new Set(graders).size).toBeGreaterThanOrEqual(2);
    expect(graders.some((grader) => EARLY.has(grader))).toBe(true);
  });
});

const pathOf = ({ path, data }: (typeof entries)[number]) =>
  dhikrPath(data.occasion, slugOf(path.replace(/\.md$/u, '')));

const dynamic = (line: string) => /[*:]/u.test(line.split(/\s+/u)[0] ?? '');

describe('the permalinks', () => {
  const current = [
    ...OCCASIONS.map(({ path }) => path),
    ...GUIDE_IDS.map((guide) => GUIDES[guide].path),
    ...entries.map((entry) => pathOf(entry)),
    ...hadiths.map(({ guide, path }) => hadithPath(guide, slugOf(path.replace(/\.md$/u, '')))),
  ];

  it('spells each section and guide out in its link, as lowercase words', () => {
    expect(
      [
        ...OCCASIONS.map(({ path }) => path),
        ...GUIDE_IDS.map((guide) => GUIDES[guide].path),
      ].filter((path) => !/^\/[a-z]+(?:-[a-z]+)*\/$/u.test(path))
    ).toEqual([]);
  });

  it('gives each dhikr and each hadith its own link', () => {
    expect(new Set(current).size).toBe(current.length);
  });

  it('lists every link in permalinks.json', () => {
    expect(current.filter((path) => !permalinks.includes(path))).toEqual([]);
  });

  it('redirects every link that was ever published and is gone', () => {
    const file = join(process.cwd(), 'public/_redirects');
    const redirects = existsSync(file) ? readFileSync(file, 'utf8') : '';
    const gone = permalinks.filter((path) => !current.includes(path));
    expect(gone.filter((path) => !redirects.includes(`${path} `))).toEqual([]);
  });

  it('lists every plain redirect before the first with a splat, so Cloudflare keeps them all', () => {
    const rules = readFileSync(join(process.cwd(), 'public/_redirects'), 'utf8')
      .split('\n')
      .filter((line) => line.trim() !== '');
    const first = rules.findIndex((line) => dynamic(line));
    expect(first === -1 ? [] : rules.slice(first).filter((line) => !dynamic(line))).toEqual([]);
  });

  it('sends every redirect of a page straight to a page that is there', () => {
    const file = join(process.cwd(), 'public/_redirects');
    const targets = readFileSync(file, 'utf8')
      .split('\n')
      .map((line) => line.split(/\s+/u))
      .filter(([from, , status]) => status === '301' && from?.endsWith('/') === true)
      .map(([from, to]) => `${from} -> ${to}`);
    expect(
      targets.filter((line) => {
        const to = line.split(' -> ')[1] ?? '';
        return to !== '/' && !current.includes(to);
      })
    ).toEqual([]);
  });

  it('gives each dhikr its own title, with its context', () => {
    const titles = entries.map((entry) => fullTitle(entry.data));
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('keeps the time and place out of a title, unless the place is its name', () => {
    const named = new Set(['الدعاء بعد الأذان']);
    expect(
      entries
        .map(({ data }) => data.title)
        .filter((title) => !named.has(title))
        .filter((title) => /(^| )(عند|بعد|قبل)( |$)|في الصلاة/u.test(title))
    ).toEqual([]);
  });

  it('gives no moment that its group already says', () => {
    expect(
      entries
        .filter(({ data }) => data.when !== undefined && data.group !== undefined)
        .filter(({ data }) => bare(data.when ?? '') === bare(data.group ?? ''))
        .map(({ path }) => path)
    ).toEqual([]);
  });
});

describe('the names', () => {
  const named = entries.filter(({ data }) => data.names !== undefined);
  const texts = (name: string) =>
    new Set(
      named
        .filter(({ data }) => (data.names ?? []).includes(name))
        .map(({ body }) => body.trim().replaceAll(/[ً-ْٰ]/gu, ''))
    );

  it('never repeat the title of their dhikr', () => {
    expect(
      named.filter(({ data }) => (data.names ?? []).includes(data.title)).map(({ path }) => path)
    ).toEqual([]);
  });

  it('give a dhikr each name once', () => {
    expect(
      named
        .filter(({ data }) => new Set(data.names).size !== data.names?.length)
        .map(({ path }) => path)
    ).toEqual([]);
  });

  it('are shared only by adhkar of the same text', () => {
    const names = [...new Set(named.flatMap(({ data }) => data.names ?? []))];
    expect(names.filter((name) => texts(name).size > 1)).toEqual([]);
  });
});

describe('the headlines', () => {
  const headlines = [
    ...entries.map(({ data }) => data.headline),
    ...hadiths.map(({ data }) => data.headline),
  ];
  const sections = [
    ...OCCASIONS.map(({ title }) => title),
    ...GUIDE_IDS.map((guide) => GUIDES[guide].title),
  ];

  it('gives each hadith its own', () => {
    const own = hadiths.map(({ data }) => data.headline);
    expect(new Set(own).size).toBe(own.length);
  });

  it('are shared only by adhkar of the same text', () => {
    expect(headlines.filter((headline) => textsOf(headline).size > 1)).toEqual([]);
  });

  it('carry no time or place of the site', () => {
    expect(
      headlines.filter((headline) =>
        /في الصباح والمساء|عند النوم|بعد الصلاة|^ذكر |^دعاء النوم/u.test(headline)
      )
    ).toEqual([]);
  });

  it('fit a search result', () => {
    expect(headlines.filter((headline) => headline.length > HEADLINE_LENGTH)).toEqual([]);
  });

  it('name no section of the site', () => {
    expect(
      headlines.filter((headline) => sections.some((section) => headline.includes(section)))
    ).toEqual([]);
  });
});

describe('the posters', () => {
  const dir = join(process.cwd(), 'public/posters');
  const drawn = existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((path) => path.endsWith('.png'))
        .map((path) => `posters/${path}`)
    : [];
  const wanted = Effect.runSync(
    postersOf(entries, {
      'sunan-al-jumuah': hadithsOf('sunan-al-jumuah'),
      'al-tibb-al-nabawi': hadithsOf('al-tibb-al-nabawi'),
    })
  ).flatMap((poster) =>
    FORMATS.flatMap((format) => themesOf(format).map((theme) => posterFile(poster, format, theme)))
  );

  it('is drawn for each section, format, and theme as it is now (run bun run posters)', () => {
    expect(wanted.filter((file) => !drawn.includes(file))).toEqual([]);
  });

  it('keeps no poster of an older text', () => {
    expect(drawn.filter((file) => !wanted.includes(file))).toEqual([]);
  });
});

describe('the sharing cards', () => {
  const og = join(process.cwd(), 'public/og');
  const drawn = readdirSync(og, { recursive: true, encoding: 'utf8' })
    .filter((path) => path.endsWith('.png'))
    .map((path) => `og/${path}`);
  const wanted = [
    ...entries.map(({ path, body, data }) =>
      cardFile(cardOf(data, body), data.occasion, slugOf(path.replace(/\.md$/u, '')))
    ),
    ...hadiths.map(({ guide, path, body, data }) =>
      cardFile(hadithCardOf(guide, data, body), guide, slugOf(path.replace(/\.md$/u, '')))
    ),
  ];

  it('is drawn for each dhikr and each hadith as it is now (run bun run opengraph:adhkar)', () => {
    expect(wanted.filter((file) => !drawn.includes(file))).toEqual([]);
  });

  it('keeps no card of an older text', () => {
    expect(drawn.filter((file) => !wanted.includes(file))).toEqual([]);
  });

  it('ends no text on a negation', () => {
    const last = entries
      .map(({ body, data }) => cardOf(data, body))
      .filter((card) => card.cut)
      .flatMap((card) => card.blocks.map((block) => block.at(-1)!.split(' ').at(-1)!));
    expect(last.filter((word) => /^(لَا|لَآ|إِلَّا|إِلَهَ|إِلَـٰهَ|لَمْ|لَنْ|مَا)$/u.test(word))).toEqual([]);
  });
});

describe('the frontmatter', () => {
  const { path, raw } = entries[0]!;
  const takhrij = raw['takhrij'] as Record<string, unknown>;

  it('takes the occasion from the folder and the order from the file name', () => {
    const data = Effect.runSync(decodeDhikr('ind-al-nawm/07-ayat-al-kursi.md', raw));
    expect([data.occasion, data.order]).toEqual(['ind-al-nawm', 7]);
  });

  it('refuses a folder that is no section', () => {
    expect(issuesOf(decodeDhikr('nawm/07-ayat-al-kursi.md', raw))).toContain('nawm/07');
  });

  it('refuses a file name without its order', () => {
    expect(issuesOf(decodeDhikr('ind-al-nawm/ayat-al-kursi.md', raw))).toContain('01-');
  });

  it.each(['occasion', 'order'])('refuses %s, which the path already gives', (key) => {
    expect(issuesOf(decodeDhikr(path, { ...raw, [key]: 1 }))).toContain(key);
  });

  it('refuses a group that has no link', () => {
    expect(issuesOf(decodeDhikr(path, { ...raw, group: 'بقية الأقسام' }))).toContain('group');
  });

  it.each(['ضعيف', 'حسن لغيره، وفيه منكر', 'إسناده ضعيف', 'غريب'])(
    'refuses the ruling «%s»',
    (ruling) => {
      expect(issuesOf(decodeDhikr(path, { ...raw, takhrij: { ...takhrij, ruling } }))).toContain(
        'ruling'
      );
    }
  );

  it.each(['إسناده جيد', 'لا بأس به مرفوعا', 'ثابت'])(
    'takes the ruling «%s», which accepts it',
    (ruling) => {
      expect(
        issuesOf(decodeDhikr(path, { ...raw, takhrij: { ...takhrij, ruling } }))
      ).toBeUndefined();
    }
  );

  it.each(['translation', 'tags'])('refuses a dhikr without its %s', (key) => {
    const { [key]: _, ...rest } = raw;
    expect(issuesOf(decodeDhikr(path, rest))).toContain(key);
  });

  const tags = raw['tags'] as ReadonlyArray<string>;

  it.each([
    ['fewer than eight tags', tags.slice(0, 7)],
    ['more than eighty tags', TAGS.slice(0, QURAN_TAGS + 1)],
    ['a tag outside the approved list', [...tags.slice(1), 'وسم لم يعتمد']],
    ['a repeated tag', [...tags.slice(1), tags[1]]],
  ])('refuses %s', (_, value) => {
    expect(issuesOf(decodeDhikr(path, { ...raw, tags: value }))).toContain('tags');
  });

  it.each(['الذِّكر', 'الـذكر'])('refuses the mark in «%s»', (tag) => {
    const value = [...tags.slice(1), tag];
    expect(issuesOf(decodeDhikr(path, { ...raw, tags: value }))).toContain('no marks');
  });

  it('refuses a dash in the translation', () => {
    const translation = `Glory be to Allah ${String.fromCodePoint(0x2014)} and praise`;
    expect(issuesOf(decodeDhikr(path, { ...raw, translation }))).toContain('translation');
  });

  it('gives a hadith its order from the file name', () => {
    const { path: file, raw: frontmatter } = hadiths[0]!;
    expect(Effect.runSync(decodeHadith(file, frontmatter)).order).toBe(Number(file.slice(0, 2)));
  });
});

const MARKS = new RegExp('[\\u064B-\\u0652\\u0670]', 'gu');

describe('the translations', () => {
  it('give one text one translation in every section', () => {
    const byText = Map.groupBy(entries, ({ body }) => body.trim().replaceAll(MARKS, ''));
    const split = [...byText.values()]
      .filter((same) => new Set(same.map(({ data }) => data.translation)).size > 1)
      .map((same) => same.map(({ path }) => path));
    expect(split).toEqual([]);
  });
});

describe('the tags', () => {
  const tagged = [
    ...entries.map(({ path, data }) => ({ path, tags: data.tags, isQuran: data.quran })),
    ...hadiths.map(({ path, data }) => ({ path, tags: data.tags, isQuran: false })),
  ];

  it('give a text that is not قرآن at most fifty', () => {
    const long = tagged.filter(({ tags, isQuran }) => !isQuran && tags.length > TAG_LIMIT);
    expect(long.map(({ path }) => path)).toEqual([]);
  });

  it('approve each tag once, in Arabic order', () => {
    expect(TAGS).toEqual([...new Set(TAGS)].toSorted((a, b) => a.localeCompare(b, 'ar')));
  });

  it('approve no tag that no text uses', () => {
    const used = new Set(tagged.flatMap(({ tags }) => tags));
    expect(TAGS.filter((tag) => !used.has(tag))).toEqual([]);
  });
});
