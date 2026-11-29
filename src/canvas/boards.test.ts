import { NodeServices } from '@effect/platform-node';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { Effect } from 'effect';
import { describe, expect, it } from 'vitest';
import { boardProblems, cellsOf } from '../lib/board';
import { BOARDS, COMPONENT_NAMES } from './boards';
import { readLibrary } from './library';

const library = await Effect.runPromise(Effect.provide(readLibrary, NodeServices.layer));
const container = await AstroContainer.create();
const rendered = BOARDS.filter(({ pages }) => pages === undefined);

const PHRASING = ['p', 'span', 'dt', 'summary', 'button', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const BLOCKS = /<(?:div|p|section|article|ul|ol|li|dl|h[1-6]|nav|header|footer|table)\b/u;

const badNestingOf = (html: string): ReadonlyArray<string> =>
  PHRASING.flatMap((tag) =>
    [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'gu'))]
      .filter(([, inner]) => BLOCKS.test(inner ?? ''))
      .map(([whole]) => whole.slice(0, 80))
  );

describe('the boards', () => {
  it('has a board for every component', () => {
    expect(BOARDS.map(({ file }) => file).toSorted()).toEqual(COMPONENT_NAMES.toSorted());
  });

  it('names each board after its component', () => {
    expect(BOARDS.filter(({ board, file }) => board.name !== file)).toEqual([]);
  });

  it('shows every template as real pages', () => {
    expect(
      BOARDS.filter(({ board }) => board.layer === 'template').map(({ board, pages }) => [
        board.name,
        (pages?.(library).length ?? 0) > 0,
      ])
    ).toEqual(
      BOARDS.filter(({ board }) => board.layer === 'template').map(({ board }) => [
        board.name,
        true,
      ])
    );
  });

  it('marks every board with problems as legacy', () => {
    expect(
      BOARDS.filter(({ board }) => board.legacy !== true && boardProblems(board).length > 0).map(
        ({ board }) => board.name
      )
    ).toEqual([]);
  });

  it('finds a block inside a paragraph', () => {
    expect(badNestingOf('<p class="a"><div>x</div></p>')).toHaveLength(1);
  });

  it.each(rendered.map((entry) => [entry.board.name, entry] as const))(
    'keeps valid nesting in every cell of %s',
    async (_name, { board, component }) => {
      const pages = await Promise.all(
        cellsOf(board, library).map((cell) =>
          container.renderToString(component, {
            props: cell.props as Record<string, unknown>,
            slots: cell.slots ?? {},
          })
        )
      );
      expect(pages.flatMap((page) => badNestingOf(page))).toEqual([]);
    }
  );

  it.each(rendered.map((entry) => [entry.board.name, entry] as const))(
    'renders every cell of %s',
    async (_name, { board, component }) => {
      const cells = cellsOf(board, library);
      const pages = await Promise.all(
        cells.map((cell) =>
          container.renderToString(component, {
            props: cell.props as Record<string, unknown>,
            slots: cell.slots ?? {},
          })
        )
      );
      expect(cells.length).toBeGreaterThan(0);
      expect(cells.filter((_cell, index) => pages[index]?.trim() === '')).toEqual([]);
    }
  );
});
