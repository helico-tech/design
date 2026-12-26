import path from 'node:path';
import { root } from '@helico-tech/design-build/paths';
import type { Page } from '@playwright/test';
import { components, designs, open, pageIds, test } from './showcase';

/** `pnpm shots`: pictures for people, in `.shots/` (see tools/gallery). Same names every time, so they do not pile up. */
async function save(page: Page, name: string): Promise<void> {
  // Some scenes press a button first, and one that fails says so a moment later.
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(root, '.shots', `${name}.png`) });
}

/**
 * A screen with 2 pixels for each CSS pixel. The `deviceScaleFactor` of Playwright only acts as if: Chromium then places
 * everything on whole CSS pixels, and the picture has faults that nobody sees on a real screen. So the browser itself
 * starts with the scale of the screen, and Playwright does not set a size.
 */
async function resize(page: Page, width: number, height: number): Promise<void> {
  const session = await page.context().newCDPSession(page);
  // 0 is the scale of the screen.
  await session.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 0, mobile: false });
}

test.use({
  // The whole browser and not only its engine, which leaves out the blur behind menus and sidebars.
  channel: 'chromium',
  launchOptions: { args: ['--force-device-scale-factor=2'] },
  viewport: null,
});
test.beforeEach(({ page }) => resize(page, 1280, 800));

test.describe('@shots', () => {
  for (const design of designs) {
    for (const scheme of ['light', 'dark'] as const) {
      for (const id of pageIds) {
        test(`${id} in ${design}, ${scheme}`, async ({ page }) => {
          await open(page, `/${id}`, { design, scheme });
          await save(page, `page-${id}-${design}-${scheme}`);
          await resize(page, 390, 780);
          await save(page, `page-${id}-${design}-${scheme}-phone`);
        });
      }
    }
  }

  for (const scheme of ['light', 'dark'] as const) {
    for (const id of pageIds) {
      test(`${id} in all designs, ${scheme}`, async ({ page }) => {
        await resize(page, 1680, 900);
        await open(page, '/compare', { page: id, design: designs[0] ?? '', scheme, embed: false });
        await save(page, `compare-${id}-${scheme}`);
      });
    }
  }

  for (const scheme of ['light', 'dark'] as const) {
    for (const { name } of components) {
      test(`${name} in all designs, ${scheme}`, async ({ page }) => {
        await resize(page, 1680, 900);
        await open(page, '/compare', { page: `kit/${name}`, design: designs[0] ?? '', scheme, embed: false });
        // Tall enough for the longest of them. The width stays, so nothing in the frames moves or closes.
        const height = await page.evaluate(() => {
          const bottoms = [...document.querySelectorAll('iframe')].map((frame) => {
            const { top, width } = frame.getBoundingClientRect();
            return top + ((frame.contentDocument?.documentElement.scrollHeight ?? 0) * width) / frame.clientWidth;
          });
          return Math.ceil(Math.max(...bottoms)) + 24;
        });
        await resize(page, 1680, Math.max(500, height));
        await save(page, `compare-kit-${name}${scheme === 'dark' ? '-dark' : ''}`);
      });
    }
  }
});
