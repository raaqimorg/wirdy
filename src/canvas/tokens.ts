import { Option } from 'effect';

export type TokenGroup =
  | 'color'
  | 'tone'
  | 'font'
  | 'weight'
  | 'text'
  | 'leading'
  | 'space'
  | 'size'
  | 'radius'
  | 'border'
  | 'ring'
  | 'stroke'
  | 'underline'
  | 'opacity'
  | 'shadow'
  | 'layer'
  | 'motion';

export type Token = {
  readonly name: string;
  readonly group: TokenGroup | undefined;
  readonly light: string;
  readonly dark: Option.Option<string>;
};

const GROUP_OF: Readonly<Record<string, TokenGroup>> = {
  color: 'color',
  tone: 'tone',
  font: 'font',
  weight: 'weight',
  text: 'text',
  leading: 'leading',
  space: 'space',
  size: 'size',
  radius: 'radius',
  border: 'border',
  ring: 'ring',
  stroke: 'stroke',
  underline: 'underline',
  opacity: 'opacity',
  shadow: 'shadow',
  layer: 'layer',
  ease: 'motion',
  spring: 'motion',
  duration: 'motion',
};

const DECLARATION = /--([\w-]+):\s*([^;]+);/gu;

const declarationsOf = (block: string): ReadonlyMap<string, string> =>
  new Map(
    Array.from(block.matchAll(DECLARATION), ([, name, value]) => [name ?? '', (value ?? '').trim()])
  );

const blockAfter = (css: string, opening: string): string => {
  const start = css.indexOf(opening);
  return start === -1 ? '' : css.slice(start, css.indexOf('\n}', start));
};

export const tokensOf = (css: string): ReadonlyArray<Token> => {
  const light = declarationsOf(blockAfter(css, ':root {'));
  const dark = declarationsOf(blockAfter(css, ':root[data-theme="dark"] {'));
  return Array.from(light, ([name, value]) => ({
    name,
    group: GROUP_OF[name.split('-')[0] ?? ''],
    light: value,
    dark: Option.fromNullishOr(dark.get(name)),
  }));
};
