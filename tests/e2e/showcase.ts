import { designPackages } from '@helico-tech/design-build/paths';
import type { ComponentSpec } from '@helico-tech/design-build/specs';
import contract from '@helico-tech/ui/slots.json' with { type: 'json' };
import { expect, type Page, test as base } from '@playwright/test';
import { pages } from '../../apps/showcase/src/pages/registry';

/** Everything there is to test is found, so a new page, component or design is tested without a change here. */
export const designs: readonly string[] = designPackages().map(({ id }) => id);
export const pageIds: readonly string[] = pages.map(({ id }) => id);
// TypeScript reads a type of its own for each component from the JSON. It is written from these specs.
export const components = contract.components as unknown as readonly ComponentSpec[];

export interface View {
  design: string;
  scheme?: 'dark' | 'light';
  dir?: 'rtl';
  embed?: boolean;
  [setting: string]: boolean | string | undefined;
}

export function address(path: string, { embed = true, ...settings }: View): string {
  const query = new URLSearchParams({ scheme: 'light', window: 'active' });
  for (const [name, value] of Object.entries(settings)) if (typeof value === 'string') query.set(name, value);
  if (embed) query.set('embed', '1');
  return `${path}?${query.toString()}`;
}

/**
 * Waits until every frame, also one in a frame, has its content and its fonts. Not with `networkidle`: WebKit does not
 * always report the end of the last request of a page with many frames.
 */
export async function open(page: Page, path: string, view: View): Promise<void> {
  await page.goto(address(path, view));
  await page.waitForFunction(() => {
    const ready = (frame: Document | null): boolean =>
      frame !== null &&
      frame.readyState === 'complete' &&
      // A font is only asked for when words have their place, so place them before asking whether all fonts are there.
      frame.documentElement.getBoundingClientRect().width > 0 &&
      frame.fonts.status === 'loaded' &&
      frame.querySelector('main, .scene') !== null &&
      // These get their frame when they know their own size.
      [...frame.querySelectorAll('.compare-frame')].every((place) => place.querySelector('iframe') !== null) &&
      [...frame.querySelectorAll('iframe')].every(
        (inner) =>
          // Far from the screen, and not asked for yet.
          (inner.loading === 'lazy' && inner.contentDocument?.URL === 'about:blank') || ready(inner.contentDocument),
      );
    return ready(document);
  });
  // The words have other widths with the font, and a bar fits itself again in the frame after that.
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );
}

/** A page may not say anything in the console: errors, warnings and blocked styles all end up there. */
export const test = base.extend<{ quietConsole: void }>({
  quietConsole: [
    async ({ page }, use) => {
      const messages: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') messages.push(message.text());
      });
      page.on('pageerror', (error) => messages.push(error.message));
      // Going to the next page cancels what is still loading. That is only fine for a file that did load at some time.
      const loaded = new Set<string>();
      const cancelled = new Map<string, string>();
      page.on('requestfinished', (request) => loaded.add(request.url()));
      page.on('requestfailed', (request) => {
        const reason = request.failure()?.errorText ?? 'no reason';
        if (/ERR_ABORTED|cancell?ed/i.test(reason)) cancelled.set(request.url(), reason);
        else messages.push(`${request.url()} failed: ${reason}`);
      });
      await use();
      for (const [url, reason] of cancelled) if (!loaded.has(url)) messages.push(`${url} failed: ${reason}`);
      expect(messages, 'messages in the console').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
