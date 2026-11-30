import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { Effect } from 'effect';
import { Window } from 'happy-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SearchSheet from '../components/SearchSheet.astro';
import type { SearchRow } from '../lib/search';
import { mountSheet } from './search';

const KEY = 'search-sheet';

const ROWS: ReadonlyArray<SearchRow> = [
  {
    title: 'آية الكرسي',
    words: 'الله لا إله إلا هو الحي القيوم',
    heading: 'عند النوم',
    color: '#336699',
    emblem: 'ind-al-nawm',
    href: '/ind-al-nawm/#ayat-al-kursi',
  },
  {
    title: 'دعاء السفر',
    words: 'سبحان الذي سخر لنا هذا',
    heading: 'الخروج والسفر',
    color: '#996633',
    emblem: 'al-khuruj-wa-al-safar',
    href: '/al-khuruj-wa-al-safar/#dua-al-safar',
  },
];

const html = await (
  await AstroContainer.create()
).renderToString(SearchSheet, {
  props: { ground: 'paper' },
});

const find = <T extends Element>(selector: string, kind: abstract new () => T): T => {
  const found = document.querySelector(selector);
  if (!(found instanceof kind)) throw new TypeError(`no ${kind.name} at ${selector}`);
  return found;
};

const type = (query: string) => {
  const input = find('[data-search-input]', HTMLInputElement);
  input.value = query;
  input.dispatchEvent(new Event('input'));
};

const mountedSheet = () => {
  const sheet = find('[data-search-sheet]', HTMLDialogElement);
  Effect.runSync(mountSheet(sheet));
  window.dispatchEvent(new Event('load'));
  return { sheet, input: find('[data-search-input]', HTMLInputElement) };
};

const loaded = async () => {
  await vi.advanceTimersByTimeAsync(1000);
  await vi.waitFor(() => {
    expect(document.querySelectorAll('[data-search-list] [data-search-row]')).toHaveLength(
      ROWS.length
    );
  });
};

const GLOBALS = [
  'document',
  'sessionStorage',
  'localStorage',
  'Element',
  'Node',
  'Event',
  'MouseEvent',
  'HTMLElement',
  'HTMLAnchorElement',
  'HTMLButtonElement',
  'HTMLDialogElement',
  'HTMLInputElement',
  'HTMLTemplateElement',
] as const;

beforeEach(() => {
  const page = new Window({ url: 'https://wirdy.site/' });
  vi.stubGlobal('window', page);
  for (const name of GLOBALS) vi.stubGlobal(name, page[name]);
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(ROWS)));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  page.document.body.innerHTML = html;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the search sheet', () => {
  it('keeps the query of the page before when the index loads on its own', async () => {
    sessionStorage.setItem(KEY, 'النوم');
    mountedSheet();
    await loaded();
    expect(sessionStorage.getItem(KEY)).toBe('النوم');
  });

  it('keeps a query typed before the index loaded', async () => {
    mountedSheet();
    type('الكرسي');
    await loaded();
    expect(sessionStorage.getItem(KEY)).toBe('الكرسي');
  });

  it('forgets the query when the reader clears it', async () => {
    const { input } = mountedSheet();
    await loaded();
    type('الكرسي');
    find('[data-search-clear]', HTMLButtonElement).click();
    expect(input.value).toBe('');
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('keeps a suggestion the reader taps', async () => {
    const { input } = mountedSheet();
    await loaded();
    const word = find('[data-search-try]', HTMLElement);
    word.click();
    expect(input.value).toBe(word.textContent.trim());
    expect(sessionStorage.getItem(KEY)).toBe(input.value);
  });

  it('finds a row by the words of its index entry, and shows only that row', async () => {
    mountedSheet();
    await loaded();
    type('سخر');
    const shown = [...document.querySelectorAll('[data-search-list] [data-search-row]')].filter(
      (row) => !row.hasAttribute('hidden')
    );
    expect(shown.map((row) => row.querySelector('a')?.getAttribute('href'))).toEqual([
      '/al-khuruj-wa-al-safar/#dua-al-safar',
    ]);
    expect(shown[0]?.querySelector('[data-search-where]')?.textContent).toBe('الخروج والسفر');
  });
});
