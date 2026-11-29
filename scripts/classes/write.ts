import { Console, Effect, FileSystem, Path } from 'effect';
import { classMapOf, classNamesOf } from '../../src/lib/classes.ts';
import { root } from '../opengraph/shared.ts';
import { run } from '../run.ts';

const program = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const folder = path.join(root, 'src', 'styles', 'components');
  const sheets = (yield* fs.readDirectory(folder)).filter((file) => file.endsWith('.css'));
  for (const sheet of sheets) {
    const css = yield* fs.readFileString(path.join(folder, sheet));
    const map = path.join(folder, sheet.replace(/\.css$/u, '.classes.ts'));
    const written = classMapOf(classNamesOf(css));
    const current = yield* fs.readFileString(map).pipe(Effect.orElseSucceed(() => ''));
    if (current === written) continue;
    yield* fs.writeFileString(map, written);
    yield* Console.log(`wrote ${path.relative(root, map)}`);
  }
});

run(program);
