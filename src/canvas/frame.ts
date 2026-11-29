import { REPLAY, type FrameMessage } from './messages';

const FORCED: ReadonlyArray<readonly [pseudo: string, state: string]> = [
  [':hover', 'hover'],
  [':focus-visible', 'focus'],
  [':active', 'press'],
];

const POINTER = /\((?:any-)?(?:hover|pointer)\b/u;

const CONTROLS = ':is(a, button, summary, input, select, [tabindex])';

const strippedOf = (selector: string, pseudo: string): string => {
  const stripped = selector.replaceAll(pseudo, '').trim();
  return stripped === '' || /[\s>+~]$/u.test(stripped) ? `${stripped}${CONTROLS}` : stripped;
};

const forcedSelector = (selector: string): ReadonlyArray<string> =>
  FORCED.flatMap(([pseudo, state]) =>
    selector.includes(pseudo) && !selector.includes(':not(')
      ? [`[data-force~="${state}"] ${strippedOf(selector, pseudo)}`]
      : []
  );

const partsOf = (selectorText: string): ReadonlyArray<string> => {
  const parts: Array<string> = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < selectorText.length; index += 1) {
    const character = selectorText.charAt(index);
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (character === ',' && depth === 0) {
      parts.push(selectorText.slice(start, index));
      start = index + 1;
    }
  }
  return [...parts, selectorText.slice(start)];
};

const forcedRules = (rules: CSSRuleList): ReadonlyArray<string> =>
  [...rules].flatMap((rule) => {
    if (rule instanceof CSSStyleRule) {
      const selectors = partsOf(rule.selectorText).flatMap((part) => forcedSelector(part.trim()));
      return selectors.length === 0 ? [] : [`${selectors.join(', ')} { ${rule.style.cssText} }`];
    }
    if (rule instanceof CSSMediaRule) {
      const inner = forcedRules(rule.cssRules);
      if (inner.length === 0) return [];
      return POINTER.test(rule.conditionText)
        ? inner
        : [`@media ${rule.conditionText} { ${inner.join('\n')} }`];
    }
    if (rule instanceof CSSSupportsRule || rule instanceof CSSLayerBlockRule) {
      return forcedRules(rule.cssRules);
    }
    return [];
  });

const readableRules = (sheet: CSSStyleSheet): CSSRuleList | undefined => {
  try {
    return sheet.cssRules;
  } catch {
    return undefined;
  }
};

const forcePseudoStates = (): void => {
  const text = [...document.styleSheets].flatMap((sheet) => {
    const rules = readableRules(sheet);
    return rules === undefined ? [] : forcedRules(rules);
  });
  const style = document.createElement('style');
  style.dataset['canvasForced'] = '';
  style.textContent = text.join('\n');
  document.head.append(style);
};

type Runtime = { readonly selector: string; readonly attribute: string; readonly value: string };

const isRuntime = (value: unknown): value is Runtime =>
  typeof value === 'object' &&
  value !== null &&
  'selector' in value &&
  'attribute' in value &&
  'value' in value;

const applyRuntime = (): void => {
  for (const cell of document.querySelectorAll<HTMLElement>('[data-runtime]')) {
    const parsed: unknown = JSON.parse(cell.dataset['runtime'] ?? 'null');
    if (!isRuntime(parsed)) continue;
    const targets =
      parsed.selector === ':scope' ? [cell] : [...cell.querySelectorAll(parsed.selector)];
    for (const target of targets) target.setAttribute(parsed.attribute, parsed.value);
  }
};

const applyTheme = (): void => {
  const theme = new URLSearchParams(location.search).get('theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset['theme'] = theme;
};

const replay = (): void => {
  const shown = [...document.querySelectorAll<HTMLElement>('[data-shown]')];
  document.documentElement.dataset['emblems'] = '';
  for (const emblem of shown) delete emblem.dataset['shown'];
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      for (const emblem of shown) emblem.dataset['shown'] = '';
    });
  });
};

const reportHeight = (): void => {
  const name = document.body.dataset['frame'] ?? '';
  const send = () => {
    const message: FrameMessage = {
      canvasFrame: name,
      height: document.documentElement.scrollHeight,
    };
    parent.postMessage(message, location.origin);
  };
  new ResizeObserver(send).observe(document.body);
  send();
};

applyTheme();
addEventListener('load', () => {
  forcePseudoStates();
  applyRuntime();
  reportHeight();
});
document.addEventListener(
  'wheel',
  (event: WheelEvent) => {
    event.preventDefault();
    const message: FrameMessage = {
      canvasWheel: {
        dx: event.deltaX,
        dy: event.deltaY,
        zooming: event.ctrlKey || event.metaKey,
        x: event.clientX,
        y: event.clientY,
      },
    };
    parent.postMessage(message, location.origin);
  },
  { passive: false }
);
addEventListener('message', (event: MessageEvent<unknown>) => {
  if (event.origin === location.origin && event.data === REPLAY) replay();
});
