// The same letters on every computer, or a title fits on a Mac and not on Linux.
import '@fontsource-variable/inter/index.css';
import '@helico-tech/ui/structure.css';
import { afterEach, expect, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import type { EmulatedMedia } from './commands';

declare module 'vitest/internal/browser' {
  interface BrowserCommands {
    emulateMedia: (media: EmulatedMedia) => Promise<void>;
    movePointerAway: () => Promise<void>;
  }
}

await document.fonts.load('1rem "Inter Variable"');

// A warning of React or Base UI is a bug in a component, so it fails the test that caused it.
const messages: string[] = [];
for (const method of ['error', 'warn'] as const) {
  vi.spyOn(console, method).mockImplementation((...parts: unknown[]) => {
    messages.push(parts.map(String).join(' '));
  });
}

/** For a test that causes a message on purpose. */
export function takeConsoleMessages(): string[] {
  return messages.splice(0);
}

afterEach(async () => {
  await commands.emulateMedia({ colorScheme: 'light', contrast: null, forcedColors: null, reducedMotion: 'reduce' });
  await page.viewport(1200, 800);
  // Left on a button, it would open the tooltip of the next test.
  await commands.movePointerAway();
  expect(takeConsoleMessages()).toEqual([]);
});
