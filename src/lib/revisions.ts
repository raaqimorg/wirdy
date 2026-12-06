import { Array, Clock, Effect, Option, Order } from 'effect';
import { ChildProcess, ChildProcessSpawner } from 'effect/process';

export type Revisions = ReadonlyMap<string, string>;

export const parseRevisions = (log: string): Revisions =>
  new Map(
    log
      .split('\0')
      .flatMap((commit) => {
        const [date = '', ...files] = commit.split('\n').filter((line) => line !== '');
        return files.map((file) => [file, date] as const);
      })
      .toReversed()
  );

export const lastRevisionOf = (
  revisions: Revisions,
  files: ReadonlyArray<string>
): Option.Option<string> =>
  Array.match(
    files.flatMap((file) => Option.toArray(Option.fromNullishOr(revisions.get(file)))),
    {
      onEmpty: () => Option.none(),
      onNonEmpty: (dates) => Option.some(Array.max(dates, Order.String)),
    }
  );

export const readRevisions: Effect.Effect<
  Revisions,
  never,
  ChildProcessSpawner.ChildProcessSpawner
> = Effect.gen(function* () {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const log = yield* spawner.string(
    ChildProcess.make('git', ['log', '--format=%x00%as', '--name-only', '--', 'content'])
  );
  const pending = yield* spawner.lines(
    ChildProcess.make('git', [
      'ls-files',
      '--others',
      '--modified',
      '--exclude-standard',
      '--',
      'content',
    ])
  );
  const staged = yield* spawner.lines(
    ChildProcess.make('git', ['diff', '--name-only', '--cached', '--', 'content'])
  );
  const today = new Date(yield* Clock.currentTimeMillis).toISOString().slice(0, 10);
  return new Map([
    ...parseRevisions(log),
    ...[...pending, ...staged].filter((file) => file !== '').map((file) => [file, today] as const),
  ]);
}).pipe(Effect.orElseSucceed((): Revisions => new Map()));
