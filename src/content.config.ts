import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { Result, Schema } from 'effect';
import type { Guide } from './lib/site';
import { dhikrFrontmatter, hadithFrontmatter, STRICT } from './lib/schema';

const fromEffect = <A>(schema: Schema.Decoder<A>) => {
  const decode = Schema.decodeUnknownResult(schema, STRICT);
  return z.unknown().transform((input, context): A => {
    const decoded = decode(input);
    if (Result.isSuccess(decoded)) return decoded.success;
    context.addIssue({ code: 'custom', message: decoded.failure.message });
    return z.NEVER;
  });
};

const adhkar = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/adhkar' }),
  schema: fromEffect(dhikrFrontmatter),
});

const guide = (folder: Guide) =>
  defineCollection({
    loader: glob({ pattern: '**/*.md', base: `./content/${folder}` }),
    schema: fromEffect(hadithFrontmatter),
  });

export const collections = {
  adhkar,
  'sunan-al-jumuah': guide('sunan-al-jumuah'),
  'al-tibb-al-nabawi': guide('al-tibb-al-nabawi'),
};
