const WIDTHS = [
  { name: 'wide', query: '(min-width: 64rem)', range: '≥ 64rem' },
  { name: 'tablet', query: '(min-width: 40rem)', range: '40rem-64rem' },
  { name: 'phone', query: 'all', range: '< 40rem' },
];
const SHORT = '(max-height: 30rem)';

const host = document.createElement('wirdy-screen-badge');
const shadow = host.attachShadow({ mode: 'open' });
shadow.innerHTML = `
  <style>
    :host { all: initial; }
    output {
      position: fixed;
      left: 8px;
      bottom: calc(8px + env(safe-area-inset-bottom));
      z-index: 2147483647;
      display: flex;
      gap: 6px;
      align-items: baseline;
      padding: 4px 8px;
      border-radius: 6px;
      background: rgb(0 0 0 / 0.78);
      color: #fff;
      font: 600 11px/1.3 ui-monospace, SFMono-Regular, Menlo, monospace;
      direction: ltr;
      pointer-events: none;
      user-select: none;
    }
    span { opacity: 0.7; font-weight: 400; }
  </style>
  <output aria-hidden="true"></output>
`;
const output = shadow.querySelector('output');

const render = () => {
  const width = WIDTHS.find(({ query }) => matchMedia(query).matches) ?? WIDTHS[2];
  const short = matchMedia(SHORT).matches ? ' + short' : '';
  output.innerHTML = `${width.name}${short} <span>${width.range} · ${innerWidth} × ${innerHeight}</span>`;
};

render();
addEventListener('resize', render);
document.documentElement.append(host);
