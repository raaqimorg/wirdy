import { Effect, Record } from 'effect';
import type { Proof } from './proof';
import type { Dhikr } from './schema';
import type { MalformedMarker } from './variants';
import { statusOf } from './verification';

export type Entry = { readonly id: string; readonly data: Dhikr; readonly body: string };

export const baselineProblems = (
  entries: ReadonlyArray<Entry>,
  proofs: Readonly<Record<string, Proof>>
): Effect.Effect<ReadonlyArray<string>, MalformedMarker> =>
  Effect.gen(function* () {
    const ids = new Set(entries.map(({ id }) => id));

    const ofDhikr = yield* Effect.forEach(entries, ({ id, data, body }) =>
      Effect.map(statusOf(data, body, Record.get(proofs, id)), ({ state }) =>
        state === 'proven' ? [] : [`${id} is ${state} and must be proven`]
      )
    );

    const orphanRecords = Record.keys(proofs)
      .filter((id) => !ids.has(id))
      .map((id) => `${id} has a record but no dhikr`);

    return [...ofDhikr.flat(), ...orphanRecords];
  });
