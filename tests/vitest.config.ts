import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defaultClientConditions, defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';
import { emulateMedia, movePointerAway } from './support/commands.ts';

export default defineConfig({
  test: {
    projects: [
      {
        ssr: { resolve: { conditions: ['@helico-tech/source', ...defaultServerConditions] } },
        test: { name: 'tools', include: ['tools/**/*.test.ts'], environment: 'node' },
      },
      {
        plugins: [react()],
        // Tests read the source. The built packages are what the pages in `e2e` run on.
        resolve: { conditions: ['@helico-tech/source', ...defaultClientConditions], dedupe: ['react', 'react-dom'] },
        server: { fs: { allow: ['..'] } },
        // Found late, a dependency makes the page reload in the middle of a test.
        optimizeDeps: {
          include: ['@helico-tech/ui > @base-ui/react > use-sync-external-store/shim', 'axe-core', 'react-dom/client'],
        },
        test: {
          name: 'components',
          include: ['components/**/*.test.tsx'],
          setupFiles: ['support/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            viewport: { width: 1200, height: 800 },
            provider: playwright({
              actionTimeout: 5_000,
              contextOptions: { reducedMotion: 'reduce', colorScheme: 'light', locale: 'en-GB' },
            }),
            commands: { emulateMedia, movePointerAway },
            instances: [{ browser: 'chromium' }, { browser: 'webkit' }],
          },
        },
      },
    ],
  },
});
