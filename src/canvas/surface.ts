import { isFrameMessage, REPLAY } from './messages';

const viewport = document.querySelector<HTMLElement>('[data-viewport]');
const world = document.querySelector<HTMLElement>('[data-world]');
const zoomLabel = document.querySelector<HTMLElement>('[data-zoom-label]');
const themeChoice = document.querySelector<HTMLSelectElement>('[data-theme-choice]');
const widthChoice = document.querySelector<HTMLSelectElement>('[data-width]');
const onlyProblems = document.querySelector<HTMLInputElement>('[data-only-problems]');
const iframes = [...document.querySelectorAll<HTMLIFrameElement>('iframe[data-src]')];

const view = { x: 0, y: 0, zoom: 0.5 };

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

const draw = (): void => {
  if (world === null) return;
  world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`;
  if (zoomLabel !== null) zoomLabel.textContent = `${Math.round(view.zoom * 100)}%`;
};

const zoomAt = (factor: number, pointX: number, pointY: number): void => {
  const zoom = clamp(view.zoom * factor, 0.05, 2);
  view.x = pointX - (pointX - view.x) * (zoom / view.zoom);
  view.y = pointY - (pointY - view.y) * (zoom / view.zoom);
  view.zoom = zoom;
  draw();
};

const wheel = (
  deltaX: number,
  deltaY: number,
  zooming: boolean,
  pointX: number,
  pointY: number
) => {
  if (zooming) {
    zoomAt(Math.exp(-deltaY / 300), pointX, pointY);
    return;
  }
  view.x -= deltaX;
  view.y -= deltaY;
  draw();
};

const unsaved = new Map<string, string>();

const remember = (key: string, value: string): void => {
  try {
    localStorage.setItem(`canvas:${key}`, value);
  } catch {
    unsaved.set(key, value);
  }
};

const recall = (key: string): string | null => {
  try {
    return localStorage.getItem(`canvas:${key}`);
  } catch {
    return unsaved.get(key) ?? null;
  }
};

const setTheme = (theme: string): void => {
  try {
    if (theme === 'device') localStorage.removeItem('theme');
    else localStorage.setItem('theme', theme);
  } catch {
    remember('theme-unsaved', theme);
  }
  for (const frame of iframes) {
    const source = frame.dataset['src'] ?? '';
    frame.src =
      frame.dataset['page'] === undefined && theme !== 'device'
        ? `${source}?theme=${theme}`
        : source;
  }
  remember('theme', theme);
};

const setWidth = (width: string): void => {
  for (const frame of iframes) frame.width = width;
  remember('width', width);
};

const showOnlyProblems = (only: boolean): void => {
  for (const frame of document.querySelectorAll<HTMLElement>('[data-frame]')) {
    frame.hidden = only && frame.dataset['problems'] === undefined;
  }
};

const fit = (): void => {
  if (viewport === null || world === null) return;
  view.zoom = clamp(viewport.clientWidth / world.scrollWidth, 0.05, 1);
  view.x = 0;
  view.y = 0;
  draw();
};

const goTo = (name: string): void => {
  const target = document.querySelector<HTMLElement>(`[data-frame="${CSS.escape(name)}"]`);
  if (target === null || world === null) return;
  const worldBox = world.getBoundingClientRect();
  const box = target.getBoundingClientRect();
  view.zoom = Math.max(view.zoom, 0.6);
  draw();
  const left = (box.left - worldBox.left) / (worldBox.width / world.offsetWidth);
  const top = (box.top - worldBox.top) / (worldBox.height / world.offsetHeight);
  view.x = 48 - left * view.zoom;
  view.y = 48 - top * view.zoom;
  draw();
  for (const frame of document.querySelectorAll('[data-frame][data-active]')) {
    if (frame instanceof HTMLElement) delete frame.dataset['active'];
  }
  target.dataset['active'] = '';
};

const frameOf = (source: MessageEventSource | null): HTMLIFrameElement | undefined =>
  iframes.find((frame) => frame.contentWindow === source);

addEventListener('message', (event: MessageEvent<unknown>) => {
  if (event.origin !== location.origin || !isFrameMessage(event.data)) return;
  const frame = frameOf(event.source);
  if (frame === undefined || viewport === null) return;
  if (typeof event.data.height === 'number') frame.height = String(Math.ceil(event.data.height));
  const forwarded = event.data.canvasWheel;
  if (forwarded !== undefined) {
    const box = frame.getBoundingClientRect();
    const area = viewport.getBoundingClientRect();
    wheel(
      forwarded.dx,
      forwarded.dy,
      forwarded.zooming,
      box.left - area.left + forwarded.x * view.zoom,
      box.top - area.top + forwarded.y * view.zoom
    );
  }
});

viewport?.addEventListener(
  'wheel',
  (event) => {
    event.preventDefault();
    const area = viewport.getBoundingClientRect();
    wheel(
      event.deltaX,
      event.deltaY,
      event.ctrlKey || event.metaKey,
      event.clientX - area.left,
      event.clientY - area.top
    );
  },
  { passive: false }
);

let drag: { readonly x: number; readonly y: number } | undefined;

viewport?.addEventListener('pointerdown', (event) => {
  if (
    event.target instanceof Element &&
    event.target.closest('a, button, select, input') !== null
  ) {
    return;
  }
  drag = { x: event.clientX - view.x, y: event.clientY - view.y };
  viewport.dataset['dragging'] = '';
  viewport.setPointerCapture(event.pointerId);
});

viewport?.addEventListener('pointermove', (event) => {
  if (drag === undefined) return;
  view.x = event.clientX - drag.x;
  view.y = event.clientY - drag.y;
  draw();
});

viewport?.addEventListener('pointerup', () => {
  drag = undefined;
  delete viewport.dataset['dragging'];
});

themeChoice?.addEventListener('change', () => {
  setTheme(themeChoice.value);
});

widthChoice?.addEventListener('change', () => {
  setWidth(widthChoice.value);
});

onlyProblems?.addEventListener('change', () => {
  showOnlyProblems(onlyProblems.checked);
});

document.querySelector('[data-fit]')?.addEventListener('click', fit);

document.querySelector('[data-replay]')?.addEventListener('click', () => {
  for (const frame of iframes) frame.contentWindow?.postMessage(REPLAY, location.origin);
});

for (const button of document.querySelectorAll<HTMLElement>('[data-go]')) {
  button.addEventListener('click', () => {
    goTo(button.dataset['go'] ?? '');
  });
}

document.addEventListener('keydown', (event: KeyboardEvent) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
  if (event.key === '0') fit();
  if (event.key === '=' || event.key === '+') zoomAt(1.25, 0, 0);
  if (event.key === '-') zoomAt(0.8, 0, 0);
});

const savedTheme = recall('theme');
const savedWidth = recall('width');
if (savedTheme !== null && themeChoice !== null) {
  themeChoice.value = savedTheme;
  setTheme(savedTheme);
}
if (savedWidth !== null && widthChoice !== null) {
  widthChoice.value = savedWidth;
  setWidth(savedWidth);
}
draw();
