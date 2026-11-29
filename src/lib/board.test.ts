import { Schema } from 'effect';
import { describe, expect, it } from 'vitest';
import { board, boardProblems, cellsOf, MAX_CELLS, opaque, shapesOf, type Board } from './board';

const named = <S extends Schema.Top>(props: S, extra: Partial<Board<S, null>> = {}) =>
  board<S, null>({
    name: 'Sample',
    layer: 'composite',
    props,
    content: () => [{ name: 'short', props: {} }],
    ...extra,
  });

const namesOf = <S extends Schema.Top>(sample: Board<S, null>) =>
  cellsOf(sample, null).map(({ name }) => name);

describe('cellsOf', () => {
  it('gives one cell per literal', () => {
    const sample = named(Schema.Struct({ variant: Schema.Literals(['a', 'b', 'c']) }));
    expect(namesOf(sample)).toEqual(['variant=a, short', 'variant=b, short', 'variant=c, short']);
  });

  it('keeps a field inside its own case', () => {
    const sample = named(
      Schema.Union([
        Schema.Struct({ place: Schema.Literal('page'), fold: Schema.Literals(['none', 'rest']) }),
        Schema.Struct({ place: Schema.Literal('list') }),
      ])
    );
    expect(namesOf(sample)).toEqual([
      'place=page, fold=none, short',
      'place=page, fold=rest, short',
      'place=list, short',
    ]);
  });

  it('gives absent and present for an optional field', () => {
    const sample = named(Schema.Struct({ title: Schema.optionalKey(Schema.String) }), {
      content: () => [{ name: 'short', props: { title: 'عنوان' } }],
    });
    expect(cellsOf(sample, null).map(({ props }) => props)).toEqual([{}, { title: 'عنوان' }]);
  });

  it('takes a required text from the content', () => {
    const sample = named(Schema.Struct({ title: Schema.String }), {
      content: () => [
        { name: 'short', props: { title: 'قصير' } },
        { name: 'long', props: { title: 'عنوان أطول' } },
      ],
    });
    expect(cellsOf(sample, null).map(({ props }) => props.title)).toEqual(['قصير', 'عنوان أطول']);
  });

  it('gives both values of a boolean', () => {
    const sample = named(Schema.Struct({ open: Schema.Boolean.annotate({ data: true }) }));
    expect(namesOf(sample)).toEqual(['open=true, short', 'open=false, short']);
  });

  it('passes the slots of the content to each cell', () => {
    const sample = named(Schema.Struct({}), {
      content: () => [{ name: 'short', props: {}, slots: { default: '<p>نص</p>' } }],
    });
    expect(cellsOf(sample, null)[0]!.slots).toEqual({ default: '<p>نص</p>' });
  });

  it('shows each choice once when the shapes are too many to show', () => {
    const flags = Object.fromEntries(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((key) => [key, Schema.optionalKey(Schema.String)])
    );
    const sample = named(Schema.Struct(flags));
    expect(shapesOf(sample)).toBe(128);
    expect(cellsOf(sample, null)).toHaveLength(8);
  });
});

describe('cellsOf and the element', () => {
  it('shows no cell for a field that only picks the element', () => {
    const sample = named(
      Schema.Struct({
        variant: Schema.Literals(['a', 'b']),
        as: Schema.optionalKey(Schema.Literals(['p', 'span'])).annotateKey({ element: true }),
      })
    );
    expect(namesOf(sample)).toEqual(['variant=a, short', 'variant=b, short']);
  });
});

describe('cellsOf and the content', () => {
  it('shows no cell for a field the content fills', () => {
    const sample = named(
      Schema.Struct({
        variant: Schema.Literals(['a', 'b']),
        note: Schema.optionalKey(Schema.String).annotateKey({ content: true }),
      })
    );
    expect(namesOf(sample)).toEqual(['variant=a, short', 'variant=b, short']);
  });
});

describe('cellsOf and a restyling prop', () => {
  it('shows no cell for a class', () => {
    const sample = named(Schema.Struct({ class: Schema.optionalKey(Schema.String) }));
    expect(namesOf(sample)).toEqual(['short']);
  });
});

describe('opaque', () => {
  it('takes its value from the content', () => {
    const sample = named(Schema.Struct({ tile: opaque<{ readonly id: string }>() }), {
      content: () => [{ name: 'short', props: { tile: { id: 'nawm' } } }],
    });
    expect(cellsOf(sample, null)[0]!.props.tile.id).toBe('nawm');
  });
});

describe('boardProblems', () => {
  it('refuses a board over the cap', () => {
    const sample = named(
      Schema.Struct({
        a: Schema.Literals(['1', '2', '3', '4', '5', '6', '7']),
        b: Schema.Literals(['1', '2', '3', '4', '5', '6', '7', '8']),
      })
    );
    expect(boardProblems(sample)).toEqual([
      `Sample allows 56 shapes, more than the ${MAX_CELLS} a board may show`,
    ]);
  });

  it('refuses a visual boolean', () => {
    const sample = named(Schema.Struct({ stage: Schema.optionalKey(Schema.Boolean) }));
    expect(boardProblems(sample)).toEqual([
      'Sample.stage is a boolean that changes the look; name its choices in a union',
    ]);
  });

  it('accepts a boolean that is data', () => {
    const sample = named(Schema.Struct({ pressed: Schema.Boolean.annotate({ data: true }) }));
    expect(boardProblems(sample)).toEqual([]);
  });

  it('refuses a prop that lets a parent restyle the component', () => {
    const sample = named(Schema.Struct({ class: Schema.optionalKey(Schema.String) }));
    expect(boardProblems(sample)).toEqual([
      'Sample takes class, so a parent can restyle it from outside',
    ]);
  });

  it('finds a visual boolean inside a case', () => {
    const sample = named(
      Schema.Union([
        Schema.Struct({ place: Schema.Literal('page') }),
        Schema.Struct({ place: Schema.Literal('list'), lead: Schema.Boolean }),
      ])
    );
    expect(boardProblems(sample)).toHaveLength(1);
  });
});
