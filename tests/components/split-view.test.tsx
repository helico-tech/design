import { DesignProvider } from '@helico-tech/ui';
import { SplitView, type SplitViewProps } from '@helico-tech/ui/split-view';
import type * as React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slots } from '../support/render';

const panes: SplitViewProps['panes'] = [
  { id: 'folders', label: 'Folders', size: 'sm', min: 100, max: 300, collapsible: true, children: 'Inbox' },
  { id: 'mail', label: 'Mail', children: <button type="button">Answer</button> },
];
const view = (props: Partial<SplitViewProps> = {}, width = 800): React.ReactElement => (
  <div style={{ width, height: 300 }}>
    <SplitView panes={panes} {...props} />
  </div>
);
const width = (): number => Math.round(slots('split-pane')[0]!.getBoundingClientRect().width);
afterEach(() => localStorage.clear());

describe.each(designs)('SplitView in $id', (design) => {
  test('changes a size with the keys, within its limits, and folds with Enter', async () => {
    const onLayoutChange = vi.fn();
    const screen = await renderIn(design, view({ onLayoutChange }));
    const start = width();
    const line = screen.getByRole('separator', { name: 'Size of Folders' });
    await expect.element(line).toHaveAttribute('aria-valuenow', String(start));
    (line.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(width()).toBe(start + 16);
    await userEvent.keyboard('{End}');
    expect(width()).toBe(300);
    await userEvent.keyboard('{Enter}');
    expect(width()).toBe(0);
    await userEvent.keyboard('{Enter}');
    expect(width()).toBe(300);
    expect(onLayoutChange).toHaveBeenLastCalledWith({ sizes: { folders: 300 }, folded: [] });
  });

  test('remembers the sizes, and does not fail on something else under that name', async () => {
    localStorage.setItem('mail', '{"sizes":{"folders":180,"x":"wide"},"folded":3}');
    const screen = await renderIn(design, view({ storageKey: 'mail' }));
    expect(width()).toBe(180);
    await screen.unmount();
    localStorage.setItem('mail', 'nonsense');
    await renderIn(design, view({ storageKey: 'mail' }));
    expect(width()).toBeGreaterThan(180);
  });

  test('shows one pane at a time where there is little room, with a way back', async () => {
    const onShownChange = vi.fn();
    const screen = await renderIn(design, view({ defaultShown: 'mail', onShownChange }, 360));
    expect(slots('split-pane').map((pane) => pane.checkVisibility())).toEqual([false, true]);
    await pressTab();
    await screen.getByRole('button', { name: 'Back' }).click();
    expect(onShownChange).toHaveBeenCalledWith('folders');
    expect(slots('split-pane').map((pane) => pane.checkVisibility())).toEqual([true, false]);
    expect(document.activeElement).toBe(slots('split-pane')[0]);
  });
});

test('has no style in the HTML of a server, which a strict content policy blocks', () => {
  const html = renderToString(
    <DesignProvider design={designs[0]}>{view({ defaultLayout: { sizes: { folders: 200 } } })}</DesignProvider>,
  );
  expect([...html.matchAll(/data-slot="split[^>]*style=/g)]).toHaveLength(0);
  expect(html).toContain('split-pane');
});
