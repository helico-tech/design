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

/**
 * Tests of the built showcase: the packages as an app gets them, under a strict content security policy. Run
 * `pnpm build` first.
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  // A test that only passes the second time has found something.
  retries: 0,
  // Alone on the machine of GitHub it can use every processor. Here others work too, so the default is half of them.
  ...(process.env['CI'] ? { workers: '100%' } : {}),
  reporter: process.env['CI'] ? [['github'], ['list']] : [['list']],
  use: {
    baseURL: url,
    locale: 'en-GB',
    colorScheme: 'light',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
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
