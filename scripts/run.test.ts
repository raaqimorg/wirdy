import { describe, expect, test } from 'bun:test';
import { Effect } from 'effect';
import { TestClock } from 'effect/testing';
import { today } from './run.ts';

const dayAt = (time: string) =>
  Effect.runPromise(
    Effect.gen(function* () {
      yield* TestClock.setTime(Date.parse(time));
      return yield* today;
    }).pipe(Effect.provide(TestClock.layer()))
  );

describe('today', () => {
  test('is the date in Riyadh, not in UTC', async () => {
    expect(await dayAt('2026-11-29T22:30:00Z')).toBe('2026-11-30');
    expect(await dayAt('2026-11-30T20:59:00Z')).toBe('2026-11-30');
    expect(await dayAt('2026-11-30T21:00:00Z')).toBe('2026-12-01');
  });
});
