import { type DesignDefinition, DesignProvider, type DesignProviderProps } from '@helico-tech/ui';
import type * as React from 'react';
import { server, userEvent } from 'vitest/browser';
import { render, type RenderResult } from 'vitest-browser-react';

/** Renders in one design, with room around it, as an app would. */
export function renderIn(
  design: DesignDefinition,
  children: React.ReactNode,
  props: Omit<DesignProviderProps, 'children' | 'design'> = {},
): Promise<RenderResult> {
  return render(
    <DesignProvider design={design} {...props}>
      {children}
    </DesignProvider>,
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

/** WebKit skips buttons and links with Tab, as Safari does by default. With Option it visits everything. */
const tabKeys = server.browser === 'webkit' ? '{Alt>}{Tab}{/Alt}' : '{Tab}';
const tabBackKeys = server.browser === 'webkit' ? '{Alt>}{Shift>}{Tab}{/Shift}{/Alt}' : '{Shift>}{Tab}{/Shift}';
export const pressTab = (): Promise<void> => userEvent.keyboard(tabKeys);
export const pressTabBack = (): Promise<void> => userEvent.keyboard(tabBackKeys);

/** Lets React and the browser finish, for a test that something did not happen. */
export const settle = (milliseconds = 100): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
