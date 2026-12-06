import { Array, Data, Effect, Schema, String } from 'effect';
import type { SchemaAST } from 'effect';
import { GROUPS } from './groups';
import { OCCASION_IDS } from './occasions';
import TAGS from './tags.json';

export const STRICT: SchemaAST.ParseOptions = { onExcessProperty: 'error', errors: 'all' };

const DORAR = /^https:\/\/dorar\.net\/(hadith\/sharh|h)\/[A-Za-z0-9]+$/u;

const text = Schema.NonEmptyString;
const positive = Schema.Int.check(Schema.isGreaterThan(0));

const dorarUrl = Schema.String.check(
  Schema.isPattern(DORAR, { message: 'must be a dorar.net hadith page, not a search' })
);

const WEAK = /ضعيف|موضوع|منكر|لا أصل|شاذ/u;

const ruling = text.check(
  Schema.isPattern(/صحيح|حسن/u, { message: 'must be صحيح or حسن' }),
  Schema.makeFilter((value: string) => !WEAK.test(value), {
    message: 'must carry no ruling of weakness',
  })
);

const accepting = text.check(
  Schema.isPattern(/صحيح|حسن|جيد|ثابت|قوي|لا بأس/u, { message: 'must accept the hadith' }),
  Schema.makeFilter((value: string) => !WEAK.test(value), {
    message: 'must carry no ruling of weakness',
  })
);

const rulings = Schema.Array(
  Schema.Struct({ grader: text, source: text, ruling: accepting, url: dorarUrl })
).check(Schema.isMinLength(1));

const group = Schema.Literals(GROUPS);

const order = Schema.Int.check(
  Schema.isGreaterThan(0, {
    message: 'must come from a file name that starts with its order, as 01-',
  })
);

const APPROVED: ReadonlySet<string> = new Set(TAGS);

const tag = Schema.String.check(
  Schema.isPattern(/^[\u0621-\u063F\u0641-\u064A]+( [\u0621-\u063F\u0641-\u064A]+)*$/u, {
    message: 'must be Arabic words with no marks, one space between them',
  }),
  Schema.makeFilter((value: string) => APPROVED.has(value), {
    message: 'must be in src/lib/tags.json',
  })
);

export const QURAN_TAGS = 80;
export const TAG_LIMIT = 50;

const tags = Schema.Array(tag).check(
  Schema.isMinLength(8),
  Schema.isMaxLength(QURAN_TAGS),
  Schema.makeFilter((values: ReadonlyArray<string>) => new Set(values).size === values.length, {
    message: 'must not repeat a tag',
  })
);

const translation = text.check(
  Schema.makeFilter((value: string) => !/[\u2013\u2014]/u.test(value), {
    message: 'must have no dashes',
  })
);

const withDefault = <const L extends string | boolean>(literals: Schema.Codec<L>, value: L) =>
  literals.pipe(Schema.withDecodingDefaultKey(Effect.succeed(value)));

export const MODES = ['both', 'sabah', 'masaa'] as const;
export const FORMS = [1, 2, 3, 4] as const;

export const dhikrFrontmatter = Schema.Struct({
  title: text,
  headline: text,
  context: Schema.optionalKey(text),
  names: Schema.optionalKey(Schema.Array(text).check(Schema.isMinLength(1))),
  count: positive,
  counts: Schema.optionalKey(Schema.Array(positive).check(Schema.isMinLength(2))),
  mode: withDefault(Schema.Literals(MODES), 'both'),
  quran: withDefault(Schema.Boolean, false),
  ayat: withDefault(Schema.Literals(['all', 'first', 'fold']), 'all'),
  from: Schema.optionalKey(Schema.Array(positive).check(Schema.isMinLength(1))),
  when: Schema.optionalKey(text),
  how: Schema.optionalKey(text),
  group: Schema.optionalKey(group),
  form: Schema.optionalKey(Schema.Literals(FORMS)),
  fadl: Schema.optionalKey(text),
  takhrij: Schema.Struct({
    grader: text,
    source: text,
    ruling: accepting,
    url: dorarUrl,
  }),
  rulings: Schema.optionalKey(rulings),
  note: Schema.optionalKey(text),
  translation,
  tags,
});

const placeSchema = Schema.Struct({ occasion: Schema.Literals(OCCASION_IDS), order });

export const dhikrSchema = Schema.Struct({ ...dhikrFrontmatter.fields, ...placeSchema.fields });

export type Dhikr = typeof dhikrSchema.Type;
export type Mode = Dhikr['mode'];
export type Takhrij = Dhikr['takhrij'];
export type Ruling = NonNullable<Dhikr['rulings']>[number];

const SOURCE =
  /^https:\/\/(dorar\.net\/(hadith\/sharh|h)\/[A-Za-z0-9]+|sunnah\.com\/[a-z]+:[0-9]+[a-z]?|shamela\.ws\/book\/[0-9]+\/[0-9]+|usul\.ai\/t\/[a-z0-9-]+\/[0-9]+)$/u;

const sourceUrl = Schema.String.check(
  Schema.isPattern(SOURCE, {
    message: 'must be a hadith page on dorar.net, sunnah.com, shamela.ws, or usul.ai',
  })
);

export const hadithFrontmatter = Schema.Struct({
  title: text,
  headline: text,
  group,
  rawi: text,
  takhrij: Schema.Struct({
    grader: Schema.Literals(['البخاري', 'مسلم', 'الألباني']),
    source: text,
    ruling,
    url: sourceUrl,
    also: Schema.optionalKey(sourceUrl),
  }),
  note: Schema.optionalKey(text),
  translation,
  tags,
});

export const hadithSchema = Schema.Struct({ ...hadithFrontmatter.fields, order });

export type Hadith = typeof hadithSchema.Type;

const partsOf = (path: string) => {
  const parts = String.split(path.replace(/\.md$/u, ''), '/');
  const number = /^(\d+)-/u.exec(Array.lastNonEmpty(parts))?.[1];
  return {
    occasion: parts.at(-2) ?? '',
    order: number === undefined ? 0 : Number(number),
  };
};

export class Misplaced extends Data.TaggedError('Misplaced')<{ readonly message: string }> {}

const misplaced = (path: string) => (error: Schema.SchemaError) =>
  new Misplaced({ message: `${path}: ${error.message}` });

export const placeOf = (path: string) =>
  Effect.mapError(Schema.decodeUnknownEffect(placeSchema, STRICT)(partsOf(path)), misplaced(path));

export const orderOf = (path: string) =>
  Effect.mapError(Schema.decodeUnknownEffect(order)(partsOf(path).order), misplaced(path));

export const decodeDhikr = (path: string, frontmatter: unknown) =>
  Effect.gen(function* () {
    const data = yield* Schema.decodeUnknownEffect(dhikrFrontmatter, STRICT)(frontmatter);
    return { ...data, ...(yield* placeOf(path)) };
  });

export const decodeHadith = (path: string, frontmatter: unknown) =>
  Effect.gen(function* () {
    const data = yield* Schema.decodeUnknownEffect(hadithFrontmatter, STRICT)(frontmatter);
    return { ...data, order: yield* orderOf(path) };
  });
