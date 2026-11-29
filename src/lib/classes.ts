export const classNamesOf = (css: string): ReadonlyArray<string> =>
  [
    ...new Set(
      [
        ...css
          .replaceAll(/\/\*[\s\S]*?\*\//gu, '')
          .replaceAll(/@keyframes[\s\S]*?\n\}/gu, '')
          .matchAll(/\.([a-z][\w-]*)/gu),
      ].map(([, name = '']) => name)
    ),
  ].toSorted();

const keyOf = (name: string) => (/^[a-z_]\w*$/iu.test(name) ? name : `'${name}'`);

export const classMapOf = (names: ReadonlyArray<string>): string =>
  [
    'export const classes = {',
    ...names.map((name) => `  ${keyOf(name)}: '${name}',`),
    '} as const;',
    '',
  ].join('\n');
