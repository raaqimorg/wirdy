import { Array, Effect, Option, Order } from 'effect';
import type { AdhkarEntry, HadithEntry } from '../lib/collection';
import { formOf, hasVariants } from '../lib/variants';
import type { Library } from './library';

export const DHIKR_SHAPES = ['shortest', 'longest', 'quran', 'phrases', 'evening', 'fadl'] as const;

export type DhikrShape = (typeof DHIKR_SHAPES)[number];

export type Sample<E> = { readonly name: string; readonly entry: E };

const lengthOf = ({ body }: { readonly body?: string | undefined }): number =>
  (body ?? '').trim().length;

const byLength = Order.mapInput(Order.Number, lengthOf);

const PICKS: Readonly<
  Record<DhikrShape, (adhkar: ReadonlyArray<AdhkarEntry>) => Option.Option<AdhkarEntry>>
> = {
  shortest: (adhkar) => Array.head(Array.sort(adhkar, byLength)),
  longest: (adhkar) => Array.last(Array.sort(adhkar, byLength)),
  quran: (adhkar) => Array.findFirst(adhkar, ({ data }) => data.quran),
  phrases: (adhkar) => Array.findFirst(adhkar, ({ data }) => data.counts !== undefined),
  evening: (adhkar) => Array.findFirst(adhkar, ({ body }) => hasVariants(body ?? '')),
  fadl: (adhkar) => Array.findFirst(adhkar, ({ data }) => data.fadl !== undefined),
};

export const dhikrSamplesOf = ({ adhkar }: Library): ReadonlyArray<Sample<AdhkarEntry>> =>
  Array.getSomes(
    DHIKR_SHAPES.map((name) => Option.map(PICKS[name](adhkar), (entry) => ({ name, entry })))
  );

export const hadithSamplesOf = ({ hadiths }: Library): ReadonlyArray<Sample<HadithEntry>> => {
  const sorted = Array.sort(
    hadiths.map(({ entry }) => entry),
    byLength
  );
  return Array.getSomes([
    Option.map(Array.head(sorted), (entry) => ({ name: 'shortest', entry })),
    Option.map(Array.last(sorted), (entry) => ({ name: 'longest', entry })),
  ]);
};

export const groupRunOf = ({
  adhkar,
}: Library): { readonly title: string; readonly entries: ReadonlyArray<AdhkarEntry> } => {
  const first = adhkar.find(
    ({ data }, index) =>
      data.group !== undefined &&
      data.form === undefined &&
      adhkar[index + 1]?.data.group === data.group
  );
  const title = first?.data.group ?? '';
  return {
    title,
    entries: adhkar.filter(
      ({ data }) => data.occasion === first?.data.occasion && data.group === title
    ),
  };
};

export const choiceRunOf = ({ adhkar }: Library): ReadonlyArray<AdhkarEntry> => {
  const first = adhkar.find(({ data }) => data.form !== undefined);
  return adhkar.filter(
    ({ data }) =>
      data.form !== undefined &&
      data.occasion === first?.data.occasion &&
      data.group === first.data.group
  );
};

export const textOf = (body: string | undefined): string =>
  Effect.runSync(formOf((body ?? '').trim(), 'sabah'));

const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

export const paragraphOf = (text: string): string =>
  `<p>${text.replaceAll(/[&<>]/gu, (found) => ESCAPES[found] ?? found)}</p>`;
