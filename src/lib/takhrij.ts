import { Option, Record } from 'effect';
import type { Ruling, Takhrij } from './schema';

const VERB: Readonly<Record<string, string>> = { صحيح: 'صحّح', حسن: 'حسّن', ضعيف: 'ضعّف' };
const SAHIHAYN: ReadonlySet<string> = new Set(['البخاري', 'مسلم']);
const NUMBERED = /^(.+) ([٠-٩]+(?:\/[٠-٩]+)?)$/u;
const EXCEPT = /^(صحيح|حسن) دون (قوله|زيادة): (.+)$/u;

type Except = { readonly verb: string; readonly what: string; readonly words: string };

function bookOf(book: string, grader: string): string {
  const names = [`ل${grader}`, `ل${grader.replace(/^ال/u, 'ل')}`];
  const name = names.find((ending) => book.endsWith(` ${ending}`));
  return name === undefined ? book : book.slice(0, -name.length - 1);
}

function cite(source: string, grader: string): string {
  const match = NUMBERED.exec(source);
  return match ? `${bookOf(match[1] ?? '', grader)} (${match[2] ?? ''})` : source;
}

const exceptOf = (ruling: string): Option.Option<Except> =>
  Option.flatMap(
    Option.fromNullishOr(EXCEPT.exec(ruling)),
    ([, kind = '', what = '', words = '']) =>
      Option.map(Record.get(VERB, kind), (verb) => ({ verb, what, words }))
  );

export function takhrijLine({ grader, source, ruling }: Takhrij | Ruling): string {
  const where = cite(source, grader);
  if (SAHIHAYN.has(grader)) return where;

  return Option.match(Record.get(VERB, ruling), {
    onSome: (verb) => `${verb}ه ${grader} في ${where}`,
    onNone: () =>
      Option.match(exceptOf(ruling), {
        onSome: ({ verb, what, words }) =>
          source.startsWith('ضعيف')
            ? `${verb} ${grader} الحديث دون ${what} «${words}» (${source})`
            : `${verb}ه ${grader} في ${where} دون ${what} «${words}»`,
        onNone: () => `قال ${grader} في ${where}: ${ruling}`,
      }),
  });
}
