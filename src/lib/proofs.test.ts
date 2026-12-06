import { NodeServices } from '@effect/platform-node';
import { Effect } from 'effect';
import { describe, expect, it } from 'vitest';
import { baselineProblems } from './baseline';
import GRADERS from './graders.json';
import { readAdhkar, readProofs } from './records';

const run = <A, E>(effect: Effect.Effect<A, E, NodeServices.NodeServices>) =>
  Effect.runPromise(Effect.provide(effect, NodeServices.layer));

describe('the proofs of the adhkar', () => {
  it('prove each dhikr, and name only adhkar that exist', async () => {
    const problems = await run(
      Effect.flatMap(Effect.all([readAdhkar, readProofs]), ([adhkar, proofs]) =>
        baselineProblems(adhkar, proofs)
      )
    );
    expect(problems).toEqual([]);
  }, 30_000);

  it('cover every dhikr, each with its own id', async () => {
    const ids = (await run(readAdhkar)).map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(0);
  });

  it('cite no grader whose ruling does not count', async () => {
    const uncounted = new Set(
      GRADERS.filter((grader) => 'counted' in grader && !grader.counted).map(({ name }) => name)
    );
    expect(uncounted.size).toBeGreaterThan(0);
    const cited = (await run(readAdhkar)).flatMap(({ id, data }) =>
      [data.takhrij.grader, ...(data.rulings ?? []).map(({ grader }) => grader)]
        .filter((grader) => uncounted.has(grader))
        .map((grader) => `${id}: ${grader}`)
    );
    expect(cited).toEqual([]);
  });

  it('let in a hadith beyond the two Sahihs and al-Albani on two explicit graders, one of them early', async () => {
    const early = new Set(
      GRADERS.filter((grader) => grader.died < 1301 && !('counted' in grader)).map(
        ({ name }) => name
      )
    );
    const adhkar = await run(readAdhkar);
    const others = adhkar.filter(
      ({ data }) => !['البخاري', 'مسلم', 'الألباني'].includes(data.takhrij.grader)
    );
    expect(others.length).toBeGreaterThan(0);
    for (const { id, data } of others) {
      const graders = new Set([
        data.takhrij.grader,
        ...(data.rulings ?? []).map(({ grader }) => grader),
      ]);
      expect({ id, two: graders.size >= 2 }).toEqual({ id, two: true });
      expect({ id, early: [...graders].some((grader) => early.has(grader)) }).toEqual({
        id,
        early: true,
      });
    }
  });

  it('keep no dhikr that al-Albani grades ضعيف جدا, منكر, موضوع, or لا أصل له', async () => {
    const proofs = await run(readProofs);
    const severe = Object.entries(proofs).flatMap(([id, proof]) =>
      [
        ...proof.rulings,
        ...proof.sources.flatMap((source) => (source.state === 'present' ? [source] : [])),
      ]
        .filter(
          ({ grader, ruling }) =>
            grader === 'الألباني' && /ضعيف جد|منكر|موضوع|لا أصل/u.test(ruling ?? '')
        )
        .map(({ url, ruling }) => `${id}: ${ruling ?? ''} ${url}`)
    );
    expect(severe).toEqual([]);
  });

  it('number each قرآن آية as its Tanzil source does', async () => {
    const [adhkar, proofs] = await run(Effect.all([readAdhkar, readProofs]));
    const quran = adhkar.filter(({ data }) => data.quran);
    expect(quran.length).toBeGreaterThan(0);
    for (const { id, data, body } of quran) {
      const tanzil = proofs[id]!.sources.find((source) => source.site === 'tanzil');
      const ranges = [
        ...(tanzil?.state === 'present' ? tanzil.number : '').matchAll(
          /\d+:(\d+)(?:-\d+:(\d+))?/gu
        ),
      ].map(([, from, to]) => ({
        from: Number(from),
        length: Number(to ?? from) - Number(from) + 1,
      }));
      const suwar = body
        .trim()
        .split(/\n\s*\n/u)
        .map((surah) => surah.split('\n').filter((ayah) => ayah.trim() !== '').length);
      expect({ id, from: data.from }).toEqual({ id, from: ranges.map(({ from }) => from) });
      expect({ id, suwar }).toEqual({ id, suwar: ranges.map(({ length }) => length) });
    }
  });
});
