// The same letters on every computer, or a title fits on a Mac and not on Linux.
import '../../apps/showcase/src/fonts.css';
import '@helico-tech/ui/structure.css';
import { afterEach, expect, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import { cleanup } from 'vitest-browser-react';
import type { EmulatedMedia } from './commands';
import { undressed, wearAll } from './designs';

declare module 'vitest/internal/browser' {
  interface BrowserCommands {
    emulateMedia: (media: EmulatedMedia) => Promise<void>;
    pointer: (...args: ['move', number, number] | ['down' | 'up']) => Promise<void>;
    movePointerAway: () => Promise<void>;
  }
}

const faces = new Set(
  [...document.fonts].map(({ family, style, weight }) => {
    // A variable font says from which to which weight it goes.
    const [first = '400'] = weight.split(' ');
    return `${style} ${first} 1rem "${family.replaceAll(/["']/g, '')}"`;
  }),
);
await Promise.all([...faces].map((face) => document.fonts.load(face)));

// Chromium without a window can draw no frames at all until something about its page changes. Base UI gives the focus in a
// frame, so the first test of a file would wait for it forever.
await commands.movePointerAway();
await page.viewport(1200, 801);
await page.viewport(1200, 800);
await new Promise((drawn) => requestAnimationFrame(drawn));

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
  const bare = undressed();
  // First, or a browser gives a whole table the looks of six designs that nobody sees.
  await cleanup();
  wearAll();
  expect(bare, 'designs in the page without their styles: see wearOnly').toEqual([]);
  expect(takeConsoleMessages()).toEqual([]);
});
