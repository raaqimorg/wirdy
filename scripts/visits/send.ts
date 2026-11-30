import { Effect, Schema } from 'effect';
import { argumentsOf, run } from '../run.ts';
import { sendVisits } from './visits.ts';

const USAGE = 'bun run visits [--silent]';

const program = Effect.gen(function* () {
  const [silent] = yield* argumentsOf(
    Schema.Tuple([Schema.optionalKey(Schema.Literal('--silent'))]),
    USAGE
  );
  const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000;
  yield* sendVisits(new Date(hour), silent !== undefined);
});

run(program);
