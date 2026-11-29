import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Option } from 'effect';
import { describe, expect, it } from 'vitest';
import { tokensOf } from './tokens';

const css = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const root = css.slice(0, css.indexOf('\n}\n'));
const declared = root.match(/^\s+--[\w-]+:/gmu) ?? [];
const tokens = tokensOf(css);
const named = (name: string) => tokens.find((token) => token.name === name);

describe('tokensOf', () => {
  it('reads every token of the root block', () => {
    expect(tokens).toHaveLength(declared.length);
  });

  it('puts every token in a group', () => {
    expect(tokens.filter(({ group }) => group === undefined)).toEqual([]);
  });

  it('reads the dark value of a color', () => {
    expect(Option.getOrNull(named('color-paper')!.dark)).toBe('#060f13');
  });

  it('reads no dark value for a token the dark block leaves alone', () => {
    expect(Option.isNone(named('space-1')!.dark)).toBe(true);
  });

  it('reads a value over many lines whole', () => {
    expect(named('spring')!.light).toMatch(/^linear\([\s\S]+\)$/u);
  });

  it('groups the motion tokens together', () => {
    expect(['ease-out', 'spring', 'duration-enter'].map((name) => named(name)!.group)).toEqual([
      'motion',
      'motion',
      'motion',
    ]);
  });
});
