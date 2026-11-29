import { Array, Option, Schema, SchemaAST } from 'effect';

export const MAX_CELLS = 48;

const RESTYLING = new Set(['class', 'style']);

export type Layer = 'primitive' | 'composite' | 'template';

export type Interaction = 'rest' | 'hover' | 'focus' | 'press' | 'disabled';

export type RuntimeState = {
  readonly selector: string;
  readonly attribute: string;
  readonly values: ReadonlyArray<string>;
};

export type Content<P> = {
  readonly name: string;
  readonly props: Partial<P>;
  readonly slots?: Readonly<Record<string, string>>;
};

export type Board<S extends Schema.Top, L> = {
  readonly name: string;
  readonly layer: Layer;
  readonly props: S;
  readonly content: (library: L) => ReadonlyArray<Content<S['Type']>>;
  readonly interactions?: ReadonlyArray<Interaction>;
  readonly runtime?: ReadonlyArray<RuntimeState>;
};

export type Cell<P> = {
  readonly name: string;
  readonly props: P;
  readonly slots?: Readonly<Record<string, string>>;
};

type Props = Readonly<Record<string, unknown>>;

type Choice = { readonly label: string; readonly apply: (props: Props) => Props };

type Axis = readonly [Choice, ...ReadonlyArray<Choice>];

export const opaque = <T>() => Schema.declare((input: unknown): input is T => input !== undefined);

export const board = <S extends Schema.Top, L>(definition: Board<S, L>): Board<S, L> => definition;

const membersOf = (ast: SchemaAST.AST): ReadonlyArray<SchemaAST.Objects> => {
  if (SchemaAST.isObjects(ast)) return [ast];
  if (SchemaAST.isUnion(ast)) return ast.types.flatMap((type) => membersOf(type));
  return [];
};

const valuesOf = (ast: SchemaAST.AST): Option.Option<ReadonlyArray<unknown>> => {
  if (SchemaAST.isNever(ast)) return Option.some([]);
  if (SchemaAST.isLiteral(ast)) return Option.some([ast.literal]);
  if (SchemaAST.isBoolean(ast)) return Option.some([true, false]);
  if (!SchemaAST.isUnion(ast)) return Option.none();
  const parts = ast.types
    .filter((type) => !SchemaAST.isUndefined(type))
    .map((type) => valuesOf(type));
  return Option.map(Option.all(parts), (lists) => lists.flat());
};

const without =
  (key: string) =>
  (props: Props): Props =>
    Object.fromEntries(Object.entries(props).filter(([name]) => name !== key));

const FIXED = ['element', 'content'];

const isFixedField = (type: SchemaAST.AST): boolean =>
  FIXED.some(
    (key) => type.context?.annotations?.[key] === true || type.annotations?.[key] === true
  );

const axisOf = ({ name, type }: SchemaAST.PropertySignature): Option.Option<Axis> => {
  const key = String(name);
  if (RESTYLING.has(key) || isFixedField(type)) return Option.none();
  const absent: ReadonlyArray<Choice> = SchemaAST.isOptional(type)
    ? [{ label: `no ${key}`, apply: without(key) }]
    : [];
  const choices: ReadonlyArray<Choice> = Option.match(valuesOf(type), {
    onSome: (values) => [
      ...absent,
      ...values.map((value) => ({
        label: `${key}=${String(value)}`,
        apply: (props: Props) => ({ ...props, [key]: value }),
      })),
    ],
    onNone: () =>
      absent.length === 0
        ? []
        : [...absent, { label: `with ${key}`, apply: (props: Props) => props }],
  });
  const [first, ...rest] = choices;
  return first === undefined ? Option.none() : Option.some([first, ...rest]);
};

const axesOf = (member: SchemaAST.Objects): ReadonlyArray<Axis> =>
  Array.getSomes(member.propertySignatures.map((signature) => axisOf(signature)));

const productOf = (axes: ReadonlyArray<Axis>): ReadonlyArray<ReadonlyArray<Choice>> =>
  axes.reduce<ReadonlyArray<ReadonlyArray<Choice>>>(
    (rows, axis) => rows.flatMap((row) => axis.map((choice) => [...row, choice])),
    [[]]
  );

const coverageOf = (axes: ReadonlyArray<Axis>): ReadonlyArray<ReadonlyArray<Choice>> => {
  const base = axes.map(([first]) => first);
  return [
    base,
    ...axes.flatMap((axis, index) =>
      axis.slice(1).map((choice) => base.map((first, at) => (at === index ? choice : first)))
    ),
  ];
};

const sizeOf = (axes: ReadonlyArray<Axis>): number =>
  axes.reduce((size, axis) => size * axis.length, 1);

export const shapesOf = <S extends Schema.Top, L>(definition: Board<S, L>): number =>
  membersOf(definition.props.ast).reduce((total, member) => total + sizeOf(axesOf(member)), 0);

export const cellsOf = <S extends Schema.Top, L>(
  definition: Board<S, L>,
  library: L
): ReadonlyArray<Cell<S['Type']>> => {
  const contents = definition.content(library);
  const full = shapesOf(definition) * contents.length <= MAX_CELLS;
  return membersOf(definition.props.ast).flatMap((member) => {
    const axes = axesOf(member);
    const rows = full ? productOf(axes) : coverageOf(axes);
    return rows.flatMap((row, index) =>
      (full || index === 0 ? contents : contents.slice(0, 1)).map((content) =>
        Object.assign(
          {
            name: [...row.map(({ label }) => label), content.name].join(', '),
            props: row.reduce(
              (props, { apply }) => apply(props),
              content.props as Props
            ) as S['Type'],
          },
          content.slots === undefined ? {} : { slots: content.slots }
        )
      )
    );
  });
};

const isVisualBoolean = (ast: SchemaAST.AST): boolean => {
  if (SchemaAST.isBoolean(ast)) return ast.annotations?.['data'] !== true;
  if (SchemaAST.isUnion(ast)) return ast.types.some((type) => isVisualBoolean(type));
  return false;
};

export const boardProblems = <S extends Schema.Top, L>(
  definition: Board<S, L>
): ReadonlyArray<string> => {
  const shapes = shapesOf(definition);
  const booleans = [
    ...new Set(
      membersOf(definition.props.ast).flatMap((member) =>
        member.propertySignatures
          .filter(({ type }) => isVisualBoolean(type))
          .map(({ name }) => String(name))
      )
    ),
  ];
  const restyling = [
    ...new Set(
      membersOf(definition.props.ast).flatMap((member) =>
        member.propertySignatures
          .map(({ name }) => String(name))
          .filter((key) => RESTYLING.has(key))
      )
    ),
  ];
  return [
    ...restyling.map(
      (key) => `${definition.name} takes ${key}, so a parent can restyle it from outside`
    ),
    ...(shapes > MAX_CELLS
      ? [`${definition.name} allows ${shapes} shapes, more than the ${MAX_CELLS} a board may show`]
      : []),
    ...booleans.map(
      (key) =>
        `${definition.name}.${key} is a boolean that changes the look; name its choices in a union`
    ),
  ];
};
