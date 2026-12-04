import { Option } from 'effect';
import { describe, expect, it } from 'vitest';
import { lastRevisionOf, parseRevisions } from './revisions';

const LOG = [
  '\u00002026-12-03\n\ncontent/adhkar/ind-al-nawm/02-ayat-al-kursi.md\n',
  '\u00002026-11-29\n\ncontent/adhkar/ind-al-nawm/02-ayat-al-kursi.md\ncontent/adhkar/ind-al-nawm/01-bismika.md\n',
].join('');

describe('parseRevisions', () => {
  it('keeps the newest date of each file, since git log lists the newest commit first', () => {
    expect(parseRevisions(LOG)).toEqual(
      new Map([
        ['content/adhkar/ind-al-nawm/01-bismika.md', '2026-11-29'],
        ['content/adhkar/ind-al-nawm/02-ayat-al-kursi.md', '2026-12-03'],
      ])
    );
  });

  it('reads no dates from an empty log', () => {
    expect(parseRevisions('')).toEqual(new Map());
  });
});

describe('lastRevisionOf', () => {
  const revisions = parseRevisions(LOG);

  it('dates a page by the newest of its files', () => {
    expect(
      lastRevisionOf(revisions, [
        'content/adhkar/ind-al-nawm/01-bismika.md',
        'content/adhkar/ind-al-nawm/02-ayat-al-kursi.md',
      ])
    ).toEqual(Option.some('2026-12-03'));
  });

  it('gives no date to a page whose files git has never seen', () => {
    expect(lastRevisionOf(revisions, ['content/adhkar/ind-al-nawm/03-new.md'])).toEqual(
      Option.none()
    );
  });
});
