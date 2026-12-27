import { createServer } from 'node:net';
import { defineConfig, devices } from '@playwright/test';
import { mayRecordWebKit, withWebKit } from './support/browsers';

/** Any free port, so that several people and agents can test at the same time. Workers get it from the first process. */
async function freePort(): Promise<string> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === 'object') resolve(String(address.port));
        else reject(new Error('The system gave no port.'));
      });
    });
  });
}

process.env['SHOWCASE_PORT'] ??= await freePort();
const url = `http://127.0.0.1:${process.env['SHOWCASE_PORT']}`;

/** Without its scale of 1, which is the default: `shots.spec.ts` follows the scale of the screen, and refuses to start with one. */
const { deviceScaleFactor: _scale, ...desktopChrome } = devices['Desktop Chrome'];

/**
 * Tests of the built showcase: the packages as an app gets them, under a strict content security policy. Run
 * `pnpm build` first.
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  // The owner works on the same Mac, and other projects test there too.
  ...(process.env['CI'] ? {} : { workers: 4 }),
  // A test that only passes the second time has found something.
  retries: 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : [['list']],
  use: {
    baseURL: url,
    locale: 'en-GB',
    colorScheme: 'light',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...desktopChrome, viewport: { width: 1280, height: 800 } } },
    ...(withWebKit
      ? [
          {
            name: 'webkit',
            use: {
              ...devices['Desktop Safari'],
              viewport: { width: 1280, height: 800 },
              trace: mayRecordWebKit ? ('retain-on-failure' as const) : ('off' as const),
            },
            grepInvert: /@shots/,
          },
        ]
      : []),
  ],
  webServer: {
    command: `pnpm --filter @helico-tech/showcase exec vite preview --host 127.0.0.1 --strictPort --port ${process.env['SHOWCASE_PORT']}`,
    url,
    reuseExistingServer: false,
  },
});
