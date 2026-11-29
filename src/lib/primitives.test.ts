import { describe, expect, it } from 'vitest';
import { controlOf, stackClassOf, surfaceClassOf, textClassOf } from './primitives';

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
