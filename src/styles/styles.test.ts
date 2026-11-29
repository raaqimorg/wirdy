import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';
import { classMapOf, classNamesOf } from '../lib/classes';
import { PALETTE } from '../lib/palette';
import {
  ARC,
  DEEP_LIGHTNESS,
  LIGHTNESS,
  NIGHT,
  chromaOf,
  contrast,
  hexFromOklab,
  hexFromOklch,
  oklabOf,
} from '../lib/tone';

const STYLES = join(process.cwd(), 'src/styles');
const COMPONENTS = join(process.cwd(), 'src/components');

const read = (file: string) => readFileSync(join(STYLES, file), 'utf8');
const pascal = (name: string) =>
  name.replaceAll(/(^|-)([a-z])/gu, (_, __, c: string) => c.toUpperCase());

const componentSheets = readdirSync(join(STYLES, 'components')).filter((file) =>
  file.endsWith('.css')
);
const blocks = componentSheets.map((file) => file.replace(/\.css$/u, ''));
const sheetOf = (block: string) => `components/${block}.css`;
const componentOf = (block: string) =>
  readFileSync(join(COMPONENTS, `${pascal(block)}.astro`), 'utf8');
const camel = (name: string) => name.replaceAll(/-([a-z])/gu, (_, c: string) => c.toUpperCase());

const SRC = join(process.cwd(), 'src');
const markup = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.astro'))
  .map((file) => ({ file, source: readFileSync(join(SRC, file), 'utf8') }));
const mapImports = (source: string) =>
  [
    ...source.matchAll(
      /^import \{ classes as (\w+) \} from '[./]+\/styles\/components\/([\w-]+)\.classes';$/gmu
    ),
  ].map(([, name, block]) => ({ name: name!, block: block! }));
const classNames = new Set(blocks.flatMap((block) => classNamesOf(read(sheetOf(block)))));
const isClass = (name: string) =>
  classNames.has(name) ||
  (/(?:__|--)$/u.test(name) && [...classNames].some((known) => known.startsWith(name)));
const classesWritten = (source: string) => {
  const code = source
    .replaceAll(/<script[\s\S]*?<\/script>/gu, '')
    .replaceAll(/\w+\[(['`])[^'`]*\1\]/gu, '');
  const attributes = [...code.matchAll(/\s(?:class|place)="([^"]*)"/gu)].flatMap(([, value]) =>
    value!.split(/\s+/u)
  );
  const lists = [...code.matchAll(/class:list=\{\[([\s\S]*?)\]\}/gu)].flatMap(([, inner]) =>
    [...inner!.matchAll(/(?:^|,)\s*'([^']*)'(?=\s*(?:,|$))/gu)].flatMap(([, value]) =>
      value!.split(/\s+/u)
    )
  );
  const parts = [...code.matchAll(/['"`]([a-z][\w-]*(?:__|--)[\w-]*)/gu)].map(([, name]) => name!);
  return [...new Set([...attributes, ...lists, ...parts])].filter((name) => isClass(name));
};
const primitives = readdirSync(join(STYLES, 'primitives')).map((file) => `primitives/${file}`);
const sheets = ['tokens.css', 'base.css', 'utilities.css', 'fonts.css', ...primitives];
const everything = [...sheets, ...blocks.map((block) => sheetOf(block))].map((file) => read(file));
const all = everything.join('\n');
const tokens = read('tokens.css');

const panelOf = (block: string) =>
  read(sheetOf(block))
    .match(/\.[\w-]+__panel \{[\s\S]*?@media \(min-width: 40rem\) \{[\s\S]*?\n\}\n/u)![0]
    .replaceAll(block, 'menu');

const declarations = (block: string) =>
  [...block.matchAll(/(--[\w-]+): ([^;]+);/gu)].map(([, name, value]) => `${name}: ${value}`);
const dark = {
  device: tokens.match(/:root:not\(\[data-theme="light"\]\) \{([^}]*)\}/u)![1]!,
  chosen: tokens.match(/:root\[data-theme="dark"\] \{([^}]*)\}/u)![1]!,
};
const light = tokens.match(/^:root \{([\s\S]*?)^\}/mu)![1]!;

describe('the tokens', () => {
  it('are all defined', () => {
    const used = new Set([...all.matchAll(/var\((--[\w-]+)/gu)].map(([, name]) => name!));
    const defined = new Set([...all.matchAll(/^\s*(--[\w-]+):/gmu)].map(([, name]) => name!));
    const inline = new Set(['--tone']);
    expect([...used].filter((name) => !defined.has(name) && !inline.has(name))).toEqual([]);
  });

  it('are all used', () => {
    const defined = [...all.matchAll(/^\s*(--[\w-]+):/gmu)].map(([, name]) => name!);
    expect(
      defined.filter((name) => !all.includes(`var(${name})`) && !all.includes(`var(${name},`))
    ).toEqual([]);
  });

  it('are the same in the dark mode of the device and in a chosen dark mode', () => {
    expect(declarations(dark.device)).toEqual(declarations(dark.chosen));
  });

  it('change in the dark only where the light has a value', () => {
    const names = declarations(light).map((line) => line.split(':')[0]);
    for (const line of declarations(dark.chosen)) expect(names).toContain(line.split(':')[0]);
  });

  it('give the poster papers in the poster menu the panel by day and by night', () => {
    expect(valueOf(light, '--color-panel-day')).toBe(valueOf(light, '--color-panel'));
    expect(valueOf(light, '--color-panel-night')).toBe(valueOf(dark.chosen, '--color-panel'));
  });

  it('match the palette that the scripts and the metadata use', () => {
    expect(light).toContain(`--color-paper: ${PALETTE.paper};`);
    expect(light).toContain(`--color-panel: ${PALETTE.panel};`);
    expect(light).toContain(`--color-eggshell: ${PALETTE.eggshell};`);
    expect(light).toContain(`--color-ink: ${PALETTE.ink};`);
    expect(light).toContain(`--color-ink-muted: ${PALETTE.inkMuted};`);
    expect(dark.chosen).toContain(`--color-paper: ${PALETTE.paperDark};`);
  });

  it('give the posters the colors of the night and the tone shares the site uses', () => {
    expect(light).toContain(`--color-line: ${PALETTE.line};`);
    expect(light).toContain(`--tone-ink: ${PALETTE.toneInk};`);
    expect(dark.chosen).toContain(`--color-panel: ${PALETTE.panelDark};`);
    expect(dark.chosen).toContain(`--color-ink: ${PALETTE.inkDark};`);
    expect(dark.chosen).toContain(`--color-ink-muted: ${PALETTE.inkMutedDark};`);
    expect(dark.chosen).toContain(`--color-line: ${PALETTE.lineDark};`);
    expect(dark.chosen).toContain(`--tone-ink: ${PALETTE.toneInkDark};`);
    expect(dark.chosen).toContain(`--tone-shade: ${PALETTE.toneShadeDark};`);
  });

  it('darken the tones at night by the same share as the tone rule', () => {
    expect(light).toContain('--tone-shade: 0%;');
    expect(dark.chosen).toContain(`--tone-shade: ${Math.round((1 - NIGHT) * 100)}%;`);
  });
});

const valueOf = (block: string, name: string) =>
  block.match(new RegExp(`${name}: ([^;]+);`, 'u'))![1]!;
const shareOf = (value: string) => Number(value.match(/([\d.]+)%/u)![1]) / 100;
const hexFromHsl = (value: string) => {
  const [hue, saturation, lightness] = value.match(/[\d.]+/gu)!.map(Number) as [
    number,
    number,
    number,
  ];
  const reach = (saturation / 100) * Math.min(lightness / 100, 1 - lightness / 100);
  const channel = (offset: number) => {
    const turn = (offset + hue / 30) % 12;
    const level = lightness / 100 - reach * Math.max(-1, Math.min(turn - 3, 9 - turn, 1));
    return Math.round(level * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
};
const mix = (one: string, other: string, share: number) => {
  const [first, second] = [oklabOf(one), oklabOf(other)];
  return hexFromOklab(
    [0, 1, 2].map((index) => first[index]! * (1 - share) + second[index]! * share) as [
      number,
      number,
      number,
    ]
  );
};
const toneRule = tokens.match(/^\.tone \{([^}]*)\}/mu)![1]!;
const WASH = shareOf(valueOf(toneRule, '--tone-wash'));
const MODES = [
  ['by day', light],
  ['at night', dark.chosen],
].map(([mode, block]) => ({
  mode: mode!,
  panel: hexFromHsl(valueOf(block!, '--color-panel')),
  ink: hexFromHsl(valueOf(block!, '--color-ink')),
  share: shareOf(valueOf(block!, '--tone-ink')),
}));
const HUES = [...Array.from({ length: ARC.span + 1 }, (_, step) => (ARC.from + step) % 360), 80];
const weakestText = (lightness: number, { panel, ink, share }: (typeof MODES)[number]) =>
  Math.min(
    ...HUES.flatMap((hue) => {
      const tone = hexFromOklch(lightness, chromaOf(lightness), hue);
      const text = mix(tone, ink, share);
      return [contrast(text, panel), contrast(text, mix(tone, panel, WASH))];
    })
  );

describe('the tone text', () => {
  it.each(
    [LIGHTNESS, DEEP_LIGHTNESS].flatMap((lightness) =>
      MODES.map((mode) => [lightness, mode.mode, mode] as const)
    )
  )('keeps 4.5:1 at %s %s, on the panel and on the wash', (lightness, _, mode) => {
    expect(weakestText(lightness, mode)).toBeGreaterThanOrEqual(4.5);
  });

  it('sets the deep tones at the deepest lightness that keeps it readable at night', () => {
    const [, night] = MODES;
    expect(weakestText(DEEP_LIGHTNESS - 0.01, night!)).toBeLessThan(4.5);
  });
});

const EGGSHELL = valueOf(light, '--color-eggshell');
const alphaOf = (name: string) => Number(valueOf(tokens, name).match(/\/ ([\d.]+)\)/u)![1]);
const channels = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
const over = (base: string, top: string, share: number) => {
  const [under, above] = [channels(base), channels(top)];
  return `#${under
    .map((value, index) =>
      Math.round(above[index]! * share + value * (1 - share))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
};
const FILLS = [LIGHTNESS, DEEP_LIGHTNESS].flatMap((lightness) =>
  [light, dark.chosen].flatMap((block) =>
    HUES.map((hue) =>
      mix(
        hexFromOklch(lightness, chromaOf(lightness), hue),
        '#000000',
        shareOf(valueOf(block, '--tone-shade'))
      )
    )
  )
);

const distance = (one: string, other: string) => {
  const [first, second] = [oklabOf(one), oklabOf(other)];
  return Math.hypot(...[0, 1, 2].map((index) => first[index]! - second[index]!));
};

describe('the states on the page', () => {
  it.each([
    ['by day', light, 'white'],
    ['at night', dark.chosen, 'the ink'],
  ])('lift a control on the page away from the page on hover %s, with %s', (_, block) => {
    const paper = valueOf(block, '--color-paper').startsWith('#')
      ? valueOf(block, '--color-paper')
      : hexFromHsl(valueOf(block, '--color-paper'));
    const panel = hexFromHsl(valueOf(block, '--color-panel'));
    const ink = hexFromHsl(valueOf(block, '--color-ink'));
    const lift = block === light ? '#ffffff' : over(panel, ink, 0.08);
    expect(distance(lift, paper)).toBeGreaterThan(distance(panel, paper));
  });

  it('give the controls on the page the lift', () => {
    for (const [file, opening] of [
      ['components/group-index.css', '.group-index__link {'],
      ['primitives/control.css', '.control--lift {'],
    ] as const) {
      const sheet = read(file);
      const rule = sheet.slice(sheet.indexOf(opening), sheet.indexOf('}', sheet.indexOf(opening)));
      expect(rule).toContain('--fill-hover: var(--shadow-hover-lift);');
    }
  });

  it('build each tint on a token, not currentColor, so a hover fades in Chromium', () => {
    for (const name of ['--shadow-hover', '--shadow-pressed', '--shadow-hover-lift']) {
      expect(valueOf(tokens, name)).not.toContain('currentColor');
    }
  });
});

describe('the separators of a list', () => {
  it('start a suggestion separator at its text, past its icon', () => {
    expect(read('components/search.css')).toContain(
      'inset-inline: calc(var(--space-4) + var(--size-icon-large) + var(--space-3)) 0;'
    );
  });

  it.each([
    [
      'search',
      '.search__tries > :is(:hover, :active)::before,\n.search__tries > :is(:hover, :active) + *::before {\n  opacity: 0;',
    ],
    [
      'search-row',
      '.search-row:is(:hover, :active)::before,\n.search-row:is(:hover, :active) + .search-row::before {\n  opacity: 0;',
    ],
  ])('hide the two around a highlighted row in %s', (block, rule) => {
    expect(read(sheetOf(block))).toContain(rule);
  });
});

describe('the states on a tone', () => {
  it('darken a control filled with the tone, so its cream text gains contrast on hover and press', () => {
    for (const fill of FILLS) {
      const rest = contrast(EGGSHELL, fill);
      const hover = contrast(EGGSHELL, over(fill, '#000000', alphaOf('--shadow-hover-tone')));
      const pressed = contrast(EGGSHELL, over(fill, '#000000', alphaOf('--shadow-pressed-tone')));
      expect(hover).toBeGreaterThan(rest);
      expect(pressed).toBeGreaterThan(hover);
    }
  });

  it('give every control filled with the tone the dark layers', () => {
    const filled = [
      ['primitives/control.css', '.control--tone {'],
      ['components/poster-menu.css', '.poster-menu__save {'],
      [
        'components/wird-switch.css',
        ':root[data-wird="m"] .wird-switch__option[data-wird-form="m"] {',
      ],
    ] as const;
    for (const [file, opening] of filled) {
      const sheet = read(file);
      const rule = sheet.slice(sheet.indexOf(opening), sheet.indexOf('}', sheet.indexOf(opening)));
      expect(rule).toContain('--fill-hover: var(--shadow-hover-tone);');
      expect(rule).toContain('--fill-pressed: var(--shadow-pressed-tone);');
    }
  });

  it('keep a pressed icon on a tone at 3:1', () => {
    const pressed = Number(valueOf(tokens, '--opacity-pressed'));
    const weakest = Math.min(...FILLS.map((fill) => contrast(over(fill, EGGSHELL, pressed), fill)));
    expect(weakest).toBeGreaterThanOrEqual(3);
  });
});

const faces = [...all.matchAll(/([^{}]+)\{[^{}]*font-family: var\(--font-([\w-]+)\)/gu)].map(
  ([, selector, face]) => ({ selector: selector!.trim(), face: face! })
);

describe('the faces', () => {
  it('set the content faces only on the words of a dhikr, a hadith, or the Quran', () => {
    expect(
      faces
        .filter(({ face }) => face !== 'ui')
        .map(({ selector }) => selector)
        .toSorted()
    ).toEqual(
      [
        '.entry--quran .entry__text',
        '.entry__row .entry__words',
        '.entry__text',
        '.salawat',
        '.search-row__words',
        '.surah__ayah-end',
      ].toSorted()
    );
  });

  it('give everything else the interface face, from the body down', () => {
    expect(faces.find(({ selector }) => selector === 'body')?.face).toBe('ui');
  });
});

describe('the banner', () => {
  const banner = read('components/banner.css');

  it('straightens its corners over twice their radius, ending as its edge reaches the bar', () => {
    expect(banner).toContain(
      'animation-timeline: view(block calc(env(safe-area-inset-top) + var(--size-bar)) 0);'
    );
    expect(banner).toContain(
      'animation-range: exit calc(100% - var(--radius-large) * 2) exit 100%;'
    );
    expect(banner).toMatch(
      /@keyframes banner-flatten \{\s*to \{\s*border-end-start-radius: 0;\s*border-end-end-radius: 0;/u
    );
  });
});

describe('the component styles', () => {
  it('are each imported once, in the order of the index', () => {
    const imports = [...read('index.css').matchAll(/"\.\/components\/([\w-]+)\.css"/gu)];
    expect(imports.map(([, name]) => name!).toSorted()).toEqual(blocks.toSorted());
  });

  it.each(blocks)('%s has a class map that lists every class it selects', (block) => {
    expect(read(`components/${block}.classes.ts`)).toBe(
      classMapOf(classNamesOf(read(sheetOf(block))))
    );
  });

  it.each(blocks)('%s gives its class map to its own component as css', (block) => {
    expect(mapImports(componentOf(block))).toContainEqual({ name: 'css', block });
  });

  it('give their class map as css to their own component, and under their own name to any other file', () => {
    const strays = markup.flatMap(({ file, source }) =>
      mapImports(source)
        .filter(({ name, block }) =>
          file === `components/${pascal(block)}.astro` ? name !== 'css' : name !== camel(block)
        )
        .map(({ name, block }) => `${file}: ${name} from ${block}`)
    );
    expect(strays).toEqual([]);
  });

  it('are written by a page or a component only through their class map', () => {
    const written = markup.flatMap(({ file, source }) =>
      classesWritten(source).map((name) => `${file}: ${name}`)
    );
    expect(written).toEqual([]);
  });

  it.each(blocks)('%s belongs to a component of the same name', (block) => {
    expect(existsSync(join(COMPONENTS, `${pascal(block)}.astro`))).toBe(true);
  });

  it("gives the bar's two menus one panel, a sheet on a phone and a menu under the bar from 40rem", () => {
    expect(panelOf('poster-menu')).toBe(panelOf('section-menu'));
  });

  it.each(blocks)('%s styles only its own block', (block) => {
    const css = read(sheetOf(block)).replaceAll(/@keyframes[\s\S]*?\n\}/gu, '');
    const names = [...css.matchAll(/\.([a-z][\w-]*)/gu)].map(([, name]) => name!);
    const own = new RegExp(`^${block}(__|--|$)`, 'u');
    expect(names.filter((name) => !own.test(name))).toEqual([]);
  });
});

const lintErrorsOf = async (code: string) => {
  const { results } = await stylelint.lint({
    code,
    codeFilename: join(STYLES, 'components', 'badge.css'),
    configFile: join(process.cwd(), '.stylelintrc.json'),
  });
  return results.flatMap(({ warnings }) => warnings.map(({ rule }) => rule));
};

describe('the style lint', () => {
  it.each([
    ['a raw color', '.badge { color: oklch(0.5 0.1 80); }'],
    ['a hex color', '.badge { background: #fff; }'],
    ['a named color', '.badge { border-color: white; }'],
    ['a spacing in em', '.badge { margin-inline: 0.5em; }'],
    ['a spacing in percent', '.badge { padding-block: 2%; }'],
    ['a spacing in pixels', '.badge { gap: 3px; }'],
    ['a type size in em', '.badge { font-size: 0.9em; }'],
    ['a type size by keyword', '.badge { font-size: small; }'],
    ['a corner on one side', '.badge { border-start-start-radius: 4px; }'],
    ['a corner in percent', '.badge { border-radius: 50%; }'],
    ['a line by keyword', '.badge { border-width: thin; }'],
  ])('refuses %s outside the tokens', async (_, code) => {
    expect(await lintErrorsOf(code)).not.toEqual([]);
  });

  it('accepts the tokens and zero', async () => {
    const code = [
      '.badge {',
      '  margin: 0 calc(var(--space-2) * -1);',
      '  border-radius: var(--radius-full);',
      '  font-size: var(--text-small);',
      '  color: var(--color-ink);',
      '}',
      '',
    ].join('\n');
    expect(await lintErrorsOf(code)).toEqual([]);
  });
});

const OWNED =
  /^(?:font|font-(?:family|size|weight)|line-height|letter-spacing|color|background(?:-color|-image)?|border(?:-(?:start|end|top|bottom)-(?:start|end|left|right))?-radius|box-shadow)$/u;

const RESETS = new Set(['inherit', '0', 'none', 'transparent']);

const SYSTEM = /^(?:canvas|canvastext|selecteditem|selecteditemtext|highlight|highlighttext)$/u;

const STATE =
  /:(?:target|has|checked|disabled|hover|active|focus|focus-visible)\b|\[(?:data-|aria-|open|hidden)/u;

const CONTENT_FACE = /^var\(--font-(?:naskh|quran|ayah-end)\)$/u;

const ownedIn = (css: string): ReadonlyArray<string> =>
  [...css.replaceAll(/\/\*[\s\S]*?\*\//gu, '').matchAll(/([^{}]+)\{([^{}]*)\}/gu)]
    .filter(
      ([, selector]) =>
        !STATE.test(selector ?? '') &&
        !(selector ?? '').includes('::') &&
        !/^\s*(?:from|to|\d+%)\s*$/u.test(selector ?? '')
    )
    .flatMap(([, , body]) =>
      [...(body ?? '').matchAll(/([a-z-]+)\s*:\s*([^;]+);/gu)]
        .filter(([, property, value]) => {
          const look = (value ?? '').trim();
          return (
            OWNED.test(property ?? '') &&
            !RESETS.has(look) &&
            !SYSTEM.test(look) &&
            !CONTENT_FACE.test(look)
          );
        })
        .map(([, property]) => property ?? '')
    );

describe('the primitives', () => {
  it('find a type size set in a stylesheet', () => {
    expect(ownedIn('.badge { margin: 0; font-size: var(--text-small); }')).toEqual(['font-size']);
  });

  it('find a corner set one side at a time', () => {
    expect(
      ownedIn('.badge { border-start-start-radius: var(--radius-large); font: inherit; }')
    ).toEqual(['border-start-start-radius']);
  });

  it('find the type set in one shorthand', () => {
    expect(ownedIn('.badge { font: 700 1rem/1.5 var(--font-sans); }')).toEqual(['font']);
  });

  it('count no reset as a look', () => {
    expect(
      ownedIn('.badge { color: inherit; background: none; border-radius: 0; box-shadow: none; }')
    ).toEqual([]);
  });

  it('leave a look that follows a state to its component', () => {
    expect(
      ownedIn(
        [
          '.badge[aria-current="page"] { color: var(--color-ink); }',
          ':root[data-wird="m"] .badge[data-wird-form="m"] { background: var(--tone-select); }',
          '.badge:has(:target) { background: var(--tone-wash); }',
          '.badge[open] .badge__icon { color: var(--tone-text); }',
        ].join('\n')
      )
    ).toEqual([]);
  });

  it('count the colors the system forces as no look', () => {
    expect(
      ownedIn('@media (forced-colors: active) { .badge { color: selecteditemtext; } }')
    ).toEqual([]);
  });

  it('still find a look at rest inside a media query', () => {
    expect(
      ownedIn('@media (min-width: 40rem) { .badge { font-size: var(--text-note); } }')
    ).toEqual(['font-size']);
  });

  it('leave a drawing of a component, on a pseudo-element, to its component', () => {
    expect(
      ownedIn('.badge::after { color: var(--tone-text); background: var(--tone-text); }')
    ).toEqual([]);
  });

  it('leave a content face to the rule that keeps it on the words', () => {
    expect(ownedIn('.badge__ayah { font-family: var(--font-ayah-end); }')).toEqual([]);
  });

  it('leave a frame of an animation to its component', () => {
    expect(
      ownedIn('@keyframes found { from { background: var(--tone-flash); } 50% { color: red; } }')
    ).toEqual([]);
  });

  it('leave the gaps to the layout', () => {
    expect(ownedIn('.badge { gap: var(--space-2); column-gap: var(--space-4); }')).toEqual([]);
  });

  it('own type, color, and surfaces in every stylesheet of a component', () => {
    expect(
      blocks.flatMap((block) =>
        ownedIn(read(sheetOf(block))).map((property) => `${block}: ${property}`)
      )
    ).toEqual([]);
  });
});
