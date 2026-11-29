import { NodeServices } from '@effect/platform-node';
import { Effect } from 'effect';
import { describe, expect, it } from 'vitest';
import { readLibrary } from './library';
import {
  choiceRunOf,
  DHIKR_SHAPES,
  dhikrSamplesOf,
  groupRunOf,
  hadithSamplesOf,
  paragraphOf,
  textOf,
} from './samples';

const library = await Effect.runPromise(Effect.provide(readLibrary, NodeServices.layer));
const adhkar = dhikrSamplesOf(library);
const sample = (name: string) => adhkar.find((found) => found.name === name)!.entry;
const length = (body: string | undefined) => (body ?? '').trim().length;

describe('dhikrSamplesOf', () => {
  it('picks a real dhikr for every shape', () => {
    expect(adhkar.map(({ name }) => name)).toEqual(DHIKR_SHAPES);
  });

  it('picks the shortest dhikr by its words', () => {
    const shortest = Math.min(...library.adhkar.map(({ body }) => length(body)));
    expect(length(sample('shortest').body)).toBe(shortest);
  });

  it('picks the longest dhikr by its words', () => {
    const longest = Math.max(...library.adhkar.map(({ body }) => length(body)));
    expect(length(sample('longest').body)).toBe(longest);
  });

  it('picks a قرآن for the quran shape', () => {
    expect(sample('quran').data.quran).toBe(true);
  });

  it('picks a dhikr with phrases for the phrases shape', () => {
    expect(sample('phrases').data.counts).toBeDefined();
  });

  it('picks a dhikr with an evening form for the evening shape', () => {
    expect(sample('evening').body).toContain('{{');
  });

  it('picks a dhikr with a virtue for the fadl shape', () => {
    expect(sample('fadl').data.fadl).toBeDefined();
  });
});

describe('hadithSamplesOf', () => {
  it('picks the shortest and the longest hadith', () => {
    const [shortest, longest] = hadithSamplesOf(library);
    expect(length(shortest!.entry.body)).toBeLessThan(length(longest!.entry.body));
  });
});

describe('groupRunOf', () => {
  it('picks the adhkar of one titled group, in order', () => {
    const run = groupRunOf(library);
    expect(new Set(run.entries.map(({ data }) => data.group))).toEqual(new Set([run.title]));
    expect(run.entries.length).toBeGreaterThan(1);
  });
});

describe('choiceRunOf', () => {
  it('picks two or more wordings of one choice', () => {
    const run = choiceRunOf(library);
    expect(run.length).toBeGreaterThan(1);
    expect(run.every(({ data }) => data.form !== undefined)).toBe(true);
    expect(new Set(run.map(({ data }) => data.occasion)).size).toBe(1);
  });
});

describe('paragraphOf', () => {
  it('escapes the text it wraps', () => {
    expect(paragraphOf('أ < ب & ج')).toBe('<p>أ &lt; ب &amp; ج</p>');
  });
});

describe('textOf', () => {
  it('gives the morning form of a dhikr with two forms', () => {
    expect(textOf(sample('evening').body)).not.toContain('{{');
  });
});
