import type { AstroIntegration } from 'astro';

export const CANVAS_ROUTES: ReadonlyArray<{
  readonly pattern: string;
  readonly entrypoint: string;
}> = [
  { pattern: '/canvas', entrypoint: './src/canvas/pages/index.astro' },
  { pattern: '/canvas/frame/[board]', entrypoint: './src/canvas/pages/frame.astro' },
];

export const canvas = (flag: string | undefined): AstroIntegration => ({
  name: 'wirdy:canvas',
  hooks: {
    'astro:config:setup': ({ injectRoute, updateConfig }) => {
      if (flag !== '1') return;
      updateConfig({ devToolbar: { enabled: false } });
      for (const route of CANVAS_ROUTES) injectRoute({ ...route, prerender: true });
    },
  },
});
