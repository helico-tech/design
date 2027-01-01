import type { BrowserCommand } from 'vitest/node';

export interface EmulatedMedia {
  colorScheme?: 'dark' | 'light' | null;
  contrast?: 'more' | 'no-preference' | null;
  forcedColors?: 'active' | 'none' | null;
  reducedMotion?: 'no-preference' | 'reduce' | null;
}

/** Settings of the operating system. `null` follows the computer. `setup.ts` goes back to a known state after each test. */
export const emulateMedia: BrowserCommand<[media: EmulatedMedia]> = async ({ page }, media) => {
  await page.emulateMedia(media);
};

export const pointer: BrowserCommand<[action: 'move', x: number, y: number] | [action: 'down' | 'up']> = async (
  { page },
  ...args
) => {
  if (args[0] === 'move') await page.mouse.move(args[1], args[2], { steps: 6 });
  else await page.mouse[args[0]]();
};

/**
 * To the far corner, because small examples start at the near one. The browser is the same for all tests in a file, and
 * so is the place of the pointer.
 */
export const movePointerAway: BrowserCommand = async ({ page }) => {
  const { width, height } = page.viewportSize() ?? { width: 1200, height: 800 };
  await page.mouse.move(width - 1, height - 1);
};
