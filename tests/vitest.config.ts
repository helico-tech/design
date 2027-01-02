import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { playwright, type PlaywrightProviderOptions } from '@vitest/browser-playwright';
import { defaultClientConditions, defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';
import { baseUiParts } from '../tools/design-build/src/base-ui.ts';
import { fencePlugin } from '../tools/design-build/src/fence.ts';
import { withWebKit } from './support/browsers.ts';
import { emulateMedia, movePointerAway, pointer } from './support/commands.ts';

const browserOptions: PlaywrightProviderOptions = {
  actionTimeout: 5_000,
  contextOptions: { reducedMotion: 'reduce', colorScheme: 'light', locale: 'en-GB' },
};

/**
 * On a Mac, Firefox also wants a folder in the library of the user, although it gets a profile of its own. On the Mac of
 * the owner it then stopped with "Could not find profile folder". With another home it starts, and it leaves nothing
 * behind in the real one. Other systems ignore this variable.
 */
const firefoxHome = fileURLToPath(new URL('node_modules/.cache/firefox-home', import.meta.url));
mkdirSync(firefoxHome, { recursive: true });

export default defineConfig({
  test: {
    // The owner works on the same Mac, and other projects test there too.
    ...(process.env['CI'] ? {} : { maxWorkers: 4 }),
    projects: [
      {
        ssr: { resolve: { conditions: ['@helico-tech/source', ...defaultServerConditions] } },
        // They calculate whole designs. On a Mac that is busy with other work that can take longer than 5 seconds.
        // First and apart: beside them the browsers get half a computer, and a test that guards a speed fails for nothing.
        test: {
          name: 'tools',
          include: ['tools/**/*.test.ts'],
          environment: 'node',
          testTimeout: 30_000,
          sequence: { groupOrder: 0 },
        },
      },
      {
        plugins: [react()],
        // Tests read the source. The built packages are what the pages in `e2e` run on.
        resolve: { conditions: ['@helico-tech/source', ...defaultClientConditions], dedupe: ['react', 'react-dom'] },
        // The same step as in the build, so that the tests see the CSS that an app gets.
        css: { postcss: { plugins: [fencePlugin] } },
        server: { fs: { allow: ['..'] } },
        optimizeDeps: {
          include: [
            ...baseUiParts,
            '@helico-tech/ui > @base-ui/react > use-sync-external-store/shim',
            '@helico-tech/ui > d3-scale',
            '@helico-tech/ui > d3-shape',
            'axe-core',
            'react-dom/client',
            'react-dom/server',
          ],
        },
        test: {
          name: 'components',
          include: ['components/**/*.test.tsx'],
          sequence: { groupOrder: 1 },
          setupFiles: ['support/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            viewport: { width: 1200, height: 800 },
            provider: playwright(browserOptions),
            commands: { emulateMedia, movePointerAway, pointer },
            instances: [
              { browser: 'chromium' },
              ...(withWebKit ? [{ browser: 'webkit' } as const] : []),
              // Only for what it paints in another way than it reports.
              {
                browser: 'firefox',
                include: ['components/pixels.test.tsx'],
                provider: playwright({
                  ...browserOptions,
                  launchOptions: { env: { ...process.env, CFFIXED_USER_HOME: firefoxHome } },
                }),
              },
            ],
          },
        },
      },
    ],
  },
});
