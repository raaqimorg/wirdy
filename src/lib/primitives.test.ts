import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SchemaAST } from 'effect';
import { describe, expect, it } from 'vitest';
import {
  controlOf,
  controlProps,
  stackClassOf,
  surfaceClassOf,
  surfaceProps,
  textClassOf,
  textProps,
} from './primitives';

describe('textClassOf', () => {
  it('names the role', () => {
    expect(textClassOf({ variant: 'label' })).toEqual(['text', 'text--label']);
  });

  it('adds the ink the role allows', () => {
    expect(textClassOf({ variant: 'label', ink: 'tone' })).toEqual([
      'text',
      'text--label',
      'text--tone',
    ]);
  });
});

describe('stackClassOf', () => {
  it('names the axis and the gap', () => {
    expect(stackClassOf({ axis: 'block', gap: 'snug' })).toEqual([
      'stack',
      'stack--block',
      'stack--snug',
    ]);
  });

  it('wraps only an inline stack that asks', () => {
    expect(stackClassOf({ axis: 'inline', gap: 'base', wrap: 'wrap' })).toContain('stack--wrap');
  });
});

describe('surfaceClassOf', () => {
  it('names the kind', () => {
    expect(surfaceClassOf({ kind: 'inverse' })).toEqual(['surface', 'surface--inverse']);
  });
});

describe('controlOf', () => {
  it('maps each feedback to the hover base.css draws', () => {
    expect(
      (['lift', 'tone', 'line', 'dim'] as const).map(
        (feedback) => controlOf({ feedback, ring: 'outside' })['data-hover']
      )
    ).toEqual(['fill', 'fill', 'line', undefined]);
  });

  it('names the feedback and the ring', () => {
    expect(controlOf({ feedback: 'lift', ring: 'inside' }).class).toEqual([
      'control',
      'control--lift',
      'control--inside',
    ]);
  });

  it('names only what has a look of its own', () => {
    expect(controlOf({ feedback: 'line', ring: 'outside' }).class).toEqual(['control']);
  });
});

const literalsOf = (ast: SchemaAST.AST): ReadonlyArray<string> => {
  if (SchemaAST.isLiteral(ast)) return [String(ast.literal)];
  if (SchemaAST.isUnion(ast)) return ast.types.flatMap((type) => literalsOf(type));
  return [];
};

const fieldOf = (ast: SchemaAST.AST, name: string): ReadonlyArray<string> =>
  (SchemaAST.isUnion(ast) ? ast.types : [ast]).flatMap((member) =>
    SchemaAST.isObjects(member)
      ? member.propertySignatures
          .filter((signature) => signature.name === name)
          .flatMap(({ type }) => literalsOf(type))
      : []
  );

describe('the design system doc', () => {
  const doc = readFileSync(join(process.cwd(), 'docs', 'design-system.md'), 'utf8');
  const row = (primitive: string) =>
    doc.split('\n').find((line) => line.startsWith(`| \`${primitive}\``)) ?? '';

  it.each([
    ['Text', fieldOf(textProps.ast, 'variant')],
    ['Surface', fieldOf(surfaceProps.ast, 'kind')],
    ['Control', fieldOf(controlProps.ast, 'feedback')],
  ])('names every variant of %s in its row', (primitive, variants) => {
    expect(variants.length).toBeGreaterThan(0);
    expect(variants.filter((variant) => !row(primitive).includes(`\`${variant}\``))).toEqual([]);
  });
});
