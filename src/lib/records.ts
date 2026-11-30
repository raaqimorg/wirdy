import { Array, Data, Effect, FileSystem, Order, Path, Schema } from 'effect';
import matter from 'gray-matter';
import type { Entry } from './baseline';
import { slugOf } from './permalink';
import { decodeProof, type Proof } from './proof';
import { decodeDhikr, decodeHadith } from './schema';
import type { Guide } from './site';

export const RECORDS = 'verification';
const ADHKAR = 'content/adhkar';

const parseJson = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

export class MissingFolder extends Data.TaggedError('MissingFolder')<{
  readonly message: string;
}> {}

const filesUnder = (folder: string, extension: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    if (!(yield* fs.exists(folder))) {
      return yield* new MissingFolder({
        message: `no ${folder} folder here: run this from the root of the repository`,
      });
    }
    const paths = yield* fs.readDirectory(folder, { recursive: true });
    return Array.sort(
      Array.filter(paths, (path) => path.endsWith(extension)),
      Order.String
    );
  });

export const readJson = (path: string) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    return yield* parseJson(yield* fs.readFileString(path));
  });

export const readAdhkar = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const files = yield* filesUnder(ADHKAR, '.md');
  return yield* Effect.forEach(files, (file) =>
    Effect.gen(function* () {
      const { data: frontmatter, content } = matter(
        yield* fs.readFileString(path.join(ADHKAR, file))
      );
      const data = yield* decodeDhikr(file, frontmatter);
      const entry: Entry = {
        id: `${data.occasion}/${slugOf(file.slice(0, -3))}`,
        data,
        body: content,
      };
      return entry;
    })
  );
});

export const readHadiths = (guide: Guide) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const folder = `content/${guide}`;
    const files = yield* filesUnder(folder, '.md');
    return yield* Effect.forEach(files, (file) =>
      Effect.gen(function* () {
        const { data: frontmatter, content } = matter(
          yield* fs.readFileString(path.join(folder, file))
        );
        return {
          slug: slugOf(file.slice(0, -3)),
          data: yield* decodeHadith(file, frontmatter),
          body: content,
        };
      })
    );
  });

export const readProofs = Effect.gen(function* () {
  const path = yield* Path.Path;
  const files = yield* filesUnder(RECORDS, '.json');
  const proofs = yield* Effect.forEach(files, (file) =>
    Effect.map(
      Effect.flatMap(readJson(path.join(RECORDS, file)), decodeProof),
      (proof): readonly [string, Proof] => [file.slice(0, -5), proof]
    )
  );
  return Object.fromEntries(proofs);
});
