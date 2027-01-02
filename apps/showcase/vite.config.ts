import { existsSync } from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig, type Plugin } from 'vite';
import { fencePlugin } from '../../tools/design-build/src/fence.ts';
import { designPackages } from '../../tools/design-build/src/paths.ts';

/**
 * Everything comes from our own origin except image previews of files people choose. The dev server is left out:
 * it puts CSS in <style> elements to update it without a reload.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "style-src 'self'",
  "script-src 'self'",
  "img-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');

const strictCsp: Plugin = {
  name: 'strict-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy },
      injectTo: 'head-prepend',
    },
  ],
};

const virtualId = 'virtual:designs';

/**
 * Finds every `packages/design-*`, so a new design appears in the showcase without a change here. The dev server reads
 * the source and leaves out a file that does not exist yet. The build reads `dist`, which is what an app gets.
 */
function designs(): Plugin {
  let fromSource = true;
  return {
    name: 'designs',
    configResolved(config) {
      fromSource = config.command === 'serve';
    },
    resolveId: (id) => (id === virtualId ? `\0${virtualId}` : undefined),
    load(id) {
      if (id !== `\0${virtualId}`) return;
      const entries = designPackages().map((design) => {
        const load = (role: string, source: string, built: string): string => {
          const file = path.join(design.dir, fromSource ? source : built);
          if (existsSync(file)) return `${role}: () => import(${JSON.stringify(file)}),`;
          if (!fromSource) throw new Error(`${file} does not exist. Run "pnpm build" in the root.`);
          return '';
        };
        return `{ id: ${JSON.stringify(design.id)}, ${load('tokens', 'src/tokens.gen.css', 'dist/tokens.css')}
          ${load('styles', 'src/styles.css', 'dist/styles.css')} ${load('definition', 'src/index.ts', 'dist/index.js')} }`;
      });
      return `export const designSources = [${entries.join(',\n')}];`;
    },
    configureServer(server) {
      const reload = (file: string): void => {
        if (!/\/design-[^/]+\/src\/(?:index\.ts|styles\.css|tokens\.gen\.css)$/.test(file)) return;
        const module = server.environments.client.moduleGraph.getModuleById(`\0${virtualId}`);
        if (module) server.environments.client.moduleGraph.invalidateModule(module);
        server.environments.client.hot.send({ type: 'full-reload' });
      };
      server.watcher.add(designPackages().map((design) => path.join(design.dir, 'src')));
      server.watcher.on('add', reload);
      server.watcher.on('unlink', reload);
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: [react(), designs(), strictCsp],
  resolve: {
    dedupe: ['react', 'react-dom'],
    conditions: [...(command === 'serve' ? ['@helico-tech/source'] : []), ...defaultClientConditions],
  },
  // The built CSS of a design has this already. The dev server reads the source.
  css: { postcss: { plugins: [fencePlugin] } },
  server: { fs: { allow: ['../..'] } },
  build: {
    // `light-dark()` must arrive as written: older targets rewrite it and break nested schemes.
    target: 'esnext',
    assetsInlineLimit: 0,
    // Safari warns in the console about a file that was preloaded and used late, as in a page with many frames.
    modulePreload: false,
  },
}));
