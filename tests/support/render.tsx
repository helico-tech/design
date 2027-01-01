import { type DesignDefinition, DesignProvider, type DesignProviderProps } from '@helico-tech/ui';
import { useEffect } from 'react';
import type * as React from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { vi } from 'vitest';
import { type Locator, server, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-react';
import { wearOnly } from './designs';

/** Once before, so that the first measurement is right, and once after, for designs inside this one. */
async function dressed(design: DesignDefinition, rendering: () => Promise<RenderResult>): Promise<RenderResult> {
  wearOnly(design.id);
  const result = await rendering();
  wearOnly(design.id);
  return result;
}

/** Renders in one design, with room around it, as an app would. */
export function renderIn(
  design: DesignDefinition,
  children: React.ReactNode,
  props: Omit<DesignProviderProps, 'children' | 'design'> = {},
): Promise<RenderResult> {
  return dressed(design, () =>
    render(
      <DesignProvider design={design} {...props}>
        {children}
      </DesignProvider>,
    ),
  );
}

/** As `renderIn`, and `rerender` stays in the design. Everything keeps its state then, as in an app. */
export function renderAgainIn(
  design: DesignDefinition,
  children: React.ReactNode,
  props: Omit<DesignProviderProps, 'children' | 'design'> = {},
): Promise<RenderResult> {
  return dressed(design, () =>
    render(children, {
      wrapper: ({ children: inside }: { children: React.ReactNode }) => (
        <DesignProvider design={design} {...props}>
          {inside}
        </DesignProvider>
      ),
    }),
  );
}

/** The only element with this slot. */
export function slot(name: string): HTMLElement {
  const found = document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`);
  const [element] = found;
  if (!element || found.length > 1)
    throw new Error(`Expected one element with the slot "${name}", found ${found.length}.`);
  return element;
}

export const slots = (name: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];

/** Base UI keeps the list of a select in the page after it was open once, so count only the ones that people see. */
export const openPopups = (): number => document.querySelectorAll('[data-slot="select-popup"][data-open]').length;

/**
 * Whether a person sees all of it: inside the window, not cut off by a clip and with nothing on top. `toBeInViewport`
 * does not know about a clip or what is on top, and it waits for a frame, which WebKit on a busy Linux computer can take
 * seconds to draw.
 */
export function isInSight(element: Element): boolean {
  const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
  if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) return false;
  const [x, y] = [left + width / 2, top + height / 2];
  // Not the corners, because they can be round.
  const points = [
    [x, y],
    [left + 1, y],
    [right - 1, y],
    [x, top + 1],
    [x, bottom - 1],
  ] as const;
  return points.every((point) => element.contains(document.elementFromPoint(...point)));
}

/**
 * For words in something that closes. `toBeVisible` does not ask WebKit about `content-visibility`, and calls what is in a
 * closed panel visible.
 */
export const isShown = (words: Locator): boolean => words.element().checkVisibility({ visibilityProperty: true });

/** WebKit skips buttons and links with Tab, as Safari does by default. With Option it visits everything. */
const tabKeys = server.browser === 'webkit' ? '{Alt>}{Tab}{/Alt}' : '{Tab}';
const tabBackKeys = server.browser === 'webkit' ? '{Alt>}{Shift>}{Tab}{/Shift}{/Alt}' : '{Shift>}{Tab}{/Shift}';
export const pressTab = (): Promise<void> => userEvent.keyboard(tabKeys);
export const pressTabBack = (): Promise<void> => userEvent.keyboard(tabBackKeys);

/** A slow computer, made certain: no code gets its animation frame until the function that this returns is called. */
export function holdFrames(): () => void {
  const held: FrameRequestCallback[] = [];
  const frames = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => held.push(callback));
  return () => {
    frames.mockRestore();
    for (const callback of held) requestAnimationFrame(callback);
  };
}

/** Lets React and the browser finish, for a test that something did not happen. */
export const settle = (milliseconds = 100): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

function Started({ onStart, children }: { onStart: () => void; children: React.ReactNode }): React.ReactNode {
  useEffect(onStart, [onStart]);
  return children;
}

/**
 * Lets React take over the HTML of a server, and waits until it has. Good HTML looks the same before and after, so on a
 * busy computer a test that waits for a fixed time can be done before React has begun, and has then proved nothing.
 */
export async function hydrate(container: Element, tree: React.ReactNode): Promise<Root> {
  let root: Root;
  await new Promise<void>((resolve) => {
    root = hydrateRoot(container, <Started onStart={resolve}>{tree}</Started>);
  });
  return root!;
}

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });

/**
 * As `settle`, for after a change of size. A `ResizeObserver` only hears about it when the browser draws, and WebKit on a
 * busy computer can take longer for a frame than any fixed time. The callbacks of a frame run before its observers, so
 * only the next frame is sure to come after them, and the one after that sees what React made of it.
 */
export async function settleSize(): Promise<void> {
  await settle();
  await nextFrame();
  await nextFrame();
  await nextFrame();
}

/** One finger on a part, as a browser says it. Safari on a Mac has no `Touch`, and WebKit on Linux lets nobody make one. */
export function sayTouch(
  type: 'touchend' | 'touchmove' | 'touchstart',
  part: Element,
  { x, y }: { x: number; y: number },
): void {
  const finger = { identifier: 1, target: part, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y };
  const touches = type === 'touchend' ? [] : [finger];
  const event = new Event(type, { bubbles: true, cancelable: true });
  part.dispatchEvent(Object.assign(event, { touches, targetTouches: touches, changedTouches: [finger] }));
}
