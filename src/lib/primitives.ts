import { Schema } from 'effect';

const role = <V extends string, I extends string>(variant: V, inks: ReadonlyArray<I>) =>
  Schema.Struct({
    variant: Schema.Literal(variant),
    ink: Schema.optionalKey(inks.length === 0 ? Schema.Never : Schema.Literals(inks)),
  });

export const textStyle = Schema.Union([
  role('statement', ['faint']),
  role('title', ['muted', 'current']),
  role('headline', []),
  role('heading', []),
  role('row', ['paper']),
  role('body', ['muted', 'current']),
  role('label', ['tone', 'current', 'eggshell']),
  role('control', ['current', 'muted']),
  role('note', ['muted']),
  role('fine', ['current', 'muted', 'faint']),
  role('caption', ['faint']),
  role('display', ['current']),
  role('display-long', ['current']),
  role('lede', ['current']),
  role('strong', ['eggshell']),
  role('excerpt', []),
  role('subhead', []),
  role('kicker', []),
  role('title-compact', []),
  role('reading', []),
  role('reading-page', []),
  role('quran', []),
  role('quran-page', []),
  role('input', []),
]);

export type TextStyle = typeof textStyle.Type;

export const surfaceStyle = Schema.Struct({
  kind: Schema.Literals([
    'inverse',
    'panel',
    'track',
    'segment',
    'paper',
    'stage',
    'cover',
    'tile',
    'disc',
    'pill',
    'wash',
    'overlay',
    'fill',
    'band',
    'masthead',
    'field',
    'mark',
    'mark-line',
    'menu',
    'handle',
    'swatch',
    'swatch-day',
    'swatch-night',
  ]),
});

export type SurfaceStyle = typeof surfaceStyle.Type;

export const controlStyle = Schema.Struct({
  feedback: Schema.Literals(['fill', 'lift', 'tone', 'line', 'dim', 'self']),
  ring: Schema.Literals(['outside', 'inside']),
});

export type ControlStyle = typeof controlStyle.Type;

export const textClassOf = ({ variant, ink }: TextStyle): ReadonlyArray<string> => [
  'text',
  `text--${variant}`,
  ...(ink === undefined ? [] : [`text--${ink}`]),
];

export const surfaceClassOf = ({ kind }: SurfaceStyle): ReadonlyArray<string> => [
  'surface',
  `surface--${kind}`,
];

const HOVER = {
  fill: 'fill',
  lift: 'fill',
  tone: 'fill',
  line: 'line',
  dim: undefined,
  self: 'self',
} as const;

export const controlOf = ({
  feedback,
  ring,
}: ControlStyle): {
  readonly class: ReadonlyArray<string>;
  readonly 'data-hover': (typeof HOVER)[keyof typeof HOVER];
} => ({
  class: [
    'control',
    ...(feedback === 'lift' || feedback === 'tone' ? [`control--${feedback}`] : []),
    ...(ring === 'inside' ? ['control--inside'] : []),
  ],
  'data-hover': HOVER[feedback],
});
