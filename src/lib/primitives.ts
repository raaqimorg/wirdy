import { Schema } from 'effect';

const role = <V extends string, I extends string, E extends string>(
  variant: V,
  inks: ReadonlyArray<I>,
  elements: ReadonlyArray<E>
) =>
  Schema.Struct({
    variant: Schema.Literal(variant),
    ink: Schema.optionalKey(inks.length === 0 ? Schema.Never : Schema.Literals(inks)),
    as: Schema.optionalKey(Schema.Literals(elements)).annotateKey({ element: true }),
  });

export const textProps = Schema.Union([
  role('statement', ['faint'], ['h1', 'p', 'span']),
  role('title', ['muted', 'current'], ['a', 'h2', 'h3', 'p', 'span']),
  role('headline', [], ['h2', 'h3']),
  role('heading', [], ['h2', 'h3', 'h4']),
  role('row', ['paper'], ['a', 'span', 'p']),
  role('body', ['muted', 'current'], ['span', 'p']),
  role('label', ['tone', 'current', 'eggshell'], ['p', 'span']),
  role('control', ['current', 'muted'], ['a', 'span', 'p']),
  role('note', ['muted'], ['dd', 'p', 'span']),
  role('fine', ['current', 'muted', 'faint'], ['p', 'span']),
  role('caption', ['faint'], ['dt', 'dd', 'span', 'p']),
  role('display', ['current'], ['h1']),
  role('display-long', ['current'], ['h1']),
  role('lede', ['current'], ['p']),
  role('strong', ['eggshell'], ['a', 'span', 'p']),
  role('excerpt', [], ['span']),
  role('subhead', [], ['h2']),
  role('kicker', [], ['h2', 'h3', 'h4', 'span']),
  role('title-compact', [], ['span']),
  role('reading', [], ['div']),
  role('reading-page', [], ['div']),
  role('quran', [], ['div']),
  role('quran-page', [], ['div']),
  role('input', [], ['input']),
]);

export type TextProps = typeof textProps.Type;

type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type TextStyle = Without<TextProps, 'as'>;

const gap = Schema.Literals(['tight', 'snug', 'base', 'loose', 'section']);
const stackElement = Schema.optionalKey(
  Schema.Literals(['div', 'section', 'nav', 'header', 'footer'])
).annotateKey({ element: true });

export const stackProps = Schema.Union([
  Schema.Struct({ axis: Schema.Literal('block'), gap, as: stackElement }),
  Schema.Struct({
    axis: Schema.Literal('inline'),
    gap,
    wrap: Schema.optionalKey(Schema.Literal('wrap')),
    as: stackElement,
  }),
]);

export type StackProps = typeof stackProps.Type;

const surfaceElement = Schema.optionalKey(
  Schema.Literals(['div', 'section', 'article', 'li'])
).annotateKey({ element: true });

export const surfaceProps = Schema.Struct({
  kind: Schema.Literals([
    'inverse',
    'panel',
    'track',
    'segment',
    'paper',
    'stage',
    'cover',
    'tile',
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
  as: surfaceElement,
});

export type SurfaceProps = typeof surfaceProps.Type;

export const controlProps = Schema.Struct({
  feedback: Schema.Literals(['fill', 'lift', 'tone', 'line', 'dim', 'self']),
  ring: Schema.Literals(['outside', 'inside']),
  href: Schema.optionalKey(Schema.String).annotateKey({ element: true }),
});

export type ControlProps = typeof controlProps.Type;

export const textClassOf = ({ variant, ink }: TextStyle): ReadonlyArray<string> => [
  'text',
  `text--${variant}`,
  ...(ink === undefined ? [] : [`text--${ink}`]),
];

export const stackClassOf = (props: Without<StackProps, 'as'>): ReadonlyArray<string> => [
  'stack',
  `stack--${props.axis}`,
  `stack--${props.gap}`,
  ...(props.axis === 'inline' && props.wrap === 'wrap' ? ['stack--wrap'] : []),
];

export const surfaceClassOf = ({ kind }: Without<SurfaceProps, 'as'>): ReadonlyArray<string> => [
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
}: Omit<ControlProps, 'href'>): {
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
