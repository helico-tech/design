import { DesignProvider } from '@helico-tech/ui';
import { SplitView, type SplitViewProps } from '@helico-tech/ui/split-view';
import * as React from 'react';
import { flushSync } from 'react-dom';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settleSize, slot, slots } from '../support/render';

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
const widths = (): number[] => slots('split-pane').map((pane) => Math.round(pane.getBoundingClientRect().width));
/** Drags the line with this name, as a mouse does. */
function drag(name: string, [x, y]: readonly [number, number], steps = 4): void {
  const line = page.getByRole('separator', { name }).element();
  const box = line.getBoundingClientRect();
  const [left, top] = [box.left + box.width / 2, box.top + box.height / 2];
  const send = (type: string, part: number): boolean =>
    line.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        button: 0,
        buttons: 1,
        clientX: left + x * part,
        clientY: top + y * part,
      }),
    );
  // The browser has no such pointer, and this is not about it.
  (line as HTMLElement).setPointerCapture = () => undefined;
  send('pointerdown', 0);
  for (let step = 1; step <= steps; step += 1) flushSync(() => send('pointermove', step / steps));
  flushSync(() => send('pointerup', 1));
}
const three: SplitViewProps['panes'] = [
  { id: 'folders', label: 'Folders', size: 'sm', children: 'Inbox' },
  { id: 'list', label: 'List', size: 'sm', max: 2000, children: 'Messages' },
  { id: 'mail', label: 'Mail', min: 200, children: 'Text' },
];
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

  test('keeps the keys when a button in a pane takes that pane away', async () => {
    function Mail(): React.ReactElement {
      const [isOpen, setOpen] = React.useState(true);
      const close = (
        <button type="button" onClick={() => setOpen(false)}>
          Close
        </button>
      );
      return view({ panes: [...panes, isOpen && { id: 'person', label: 'Person', size: 'sm', children: close }] }, 900);
    }
    const screen = await renderIn(design, <Mail />);
    (screen.getByRole('button', { name: 'Close' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(slots('split-pane')).toHaveLength(2);
    await expect.poll(() => slot('split-view').contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toHaveAttribute('aria-label', 'Mail');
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
    expect(slots('split-pane').map((pane) => pane.checkVisibility({ visibilityProperty: true }))).toEqual([
      false,
      true,
    ]);
    await pressTab();
    await screen.getByRole('button', { name: 'Back' }).click();
    expect(onShownChange).toHaveBeenCalledWith('folders');
    expect(slots('split-pane').map((pane) => pane.checkVisibility({ visibilityProperty: true }))).toEqual([
      true,
      false,
    ]);
    expect(document.activeElement).toBe(slots('split-pane')[0]);
  });

  test('keeps the place in a pane that people come back to', async () => {
    const long = [
      { id: 'folders', label: 'Folders', size: 'sm' as const, children: <p style={{ height: 4000 }}>Many</p> },
      { id: 'mail', label: 'Mail', children: 'One' },
    ];
    const screen = await renderAgainIn(design, view({ panes: long, shown: 'folders' }, 360));
    const body = slots('split-pane-body')[0]!;
    body.scrollTop = 900;
    await screen.rerender(view({ panes: long, shown: 'mail' }, 360));
    await expect.element(screen.getByText('Many')).not.toBeVisible();
    await screen.rerender(view({ panes: long, shown: 'folders' }, 360));
    expect(body.scrollTop).toBe(900);
  });

  test('changes a size with a pointer, also from right to left, and gives it back with a double press', async () => {
    const screen = await renderAgainIn(design, view());
    const start = width();
    drag('Size of Folders', [40, 0]);
    expect(width()).toBe(start + 40);
    drag('Size of Folders', [900, 0]);
    expect(width()).toBe(300);
    drag('Size of Folders', [-900, 0]);
    expect(width()).toBe(100);
    // Without a look the line has no width, so a mouse of the test does not find it.
    page
      .getByRole('separator')
      .element()
      .dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await expect.poll(width).toBe(start);
    await screen.unmount();
    await renderIn(design, view(), { direction: 'rtl' });
    drag('Size of Folders', [-40, 0]);
    expect(width()).toBe(start + 40);
  });

  test('never pushes the pane that takes the rest away, also when the window is small', async () => {
    const screen = await renderAgainIn(design, view({ panes: three }, 900));
    drag('Size of List', [1500, 0]);
    expect(widths()[2]).toBe(200);
    const list = screen.getByRole('separator', { name: 'Size of List' });
    await expect.element(list).toHaveAttribute('aria-valuenow', String(widths()[1]));
    await expect.element(list).toHaveAttribute('aria-valuemax', String(widths()[1]));
    await screen.rerender(view({ panes: three }, 700));
    await settleSize();
    expect(widths()[2]).toBe(200);
    // The next drag starts from what people see, and not from what the pane was once.
    const [, now] = widths();
    drag('Size of List', [-60, 0]);
    expect(widths()[1]).toBeLessThan(now! - 20);
    // The other one, which had given up room too, takes a little of it back.
    expect(widths()[1]).toBeGreaterThanOrEqual(now! - 70);
  });

  test('has panes below each other that people change with the arrows up and down', async () => {
    const below = [
      { id: 'route', label: 'Route', children: 'Veldhaven' },
      { id: 'log', label: 'Log', size: 'sm', children: 'On time' },
    ] as const;
    const screen = await renderIn(design, view({ orientation: 'vertical', panes: below }, 300));
    const heights = (): number[] => slots('split-pane').map((pane) => Math.round(pane.getBoundingClientRect().height));
    const line = screen.getByRole('separator', { name: 'Size of Log' });
    await expect.element(line).toHaveAttribute('aria-orientation', 'horizontal');
    (line.element() as HTMLElement).focus();
    await userEvent.keyboard('{Home}');
    expect(heights()[1]).toBe(80);
    await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    expect(heights()[1]).toBe(96);
    drag('Size of Log', [0, -20]);
    expect(heights()[1]).toBe(116);
    await userEvent.keyboard('{End}');
    expect(heights()[0]).toBe(80);
  });
});

/** What no design decides, in the bare one. */
const plain = designs.at(-1)!;

describe('SplitView', () => {
  test('has one tab stop for each line, and folds with Enter only what may fold', async () => {
    const onLayoutChange = vi.fn();
    const screen = await renderIn(plain, view({ panes: three, onLayoutChange }, 900));
    await pressTab();
    const line = screen.getByRole('separator', { name: 'Size of Folders' });
    expect(document.activeElement).toBe(line.element());
    await userEvent.keyboard('{Enter}');
    expect(onLayoutChange).not.toHaveBeenCalled();
    await pressTab();
    expect(document.activeElement).toBe(screen.getByRole('separator', { name: 'Size of List' }).element());
  });

  test('changes only what the app changes, and tells it one time for each size', async () => {
    const onLayoutChange = vi.fn();
    const layout = { sizes: { folders: 200 } };
    const screen = await renderAgainIn(plain, view({ layout, onLayoutChange, storageKey: 'mine' }));
    expect(width()).toBe(200);
    (screen.getByRole('separator').element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onLayoutChange).toHaveBeenLastCalledWith({ sizes: { folders: 216 }, folded: [] });
    expect(width()).toBe(200);
    // The app keeps it, so nothing goes to the storage.
    expect(localStorage.length).toBe(0);
    await screen.rerender(view({ layout: { sizes: { folders: 300 } }, onLayoutChange }));
    expect(width()).toBe(300);
    onLayoutChange.mockClear();
    drag('Size of Folders', [80, 0]);
    expect(onLayoutChange).not.toHaveBeenCalled();
    await screen.rerender(view({ layout: {}, onLayoutChange }));
    expect(width()).toBe(240);
  });

  test('puts what people did in the storage, and starts from the default layout without it', async () => {
    const props = { storageKey: 'mail', defaultLayout: { folded: ['folders'] } };
    const screen = await renderIn(plain, view(props));
    expect(width()).toBe(0);
    const line = screen.getByRole('separator');
    await expect.element(line).toHaveAttribute('aria-valuenow', '0');
    await expect.element(line).toHaveAttribute('aria-valuemin', '0');
    (line.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}{Home}');
    expect(JSON.parse(localStorage.getItem('mail')!)).toEqual({ sizes: { folders: 100 }, folded: [] });
    await screen.unmount();
    await renderIn(plain, view(props));
    expect(width()).toBe(100);
  });

  test('gives the focus to the pane that is left when the app folds the one with it', async () => {
    const withButton = [{ ...panes[0]!, children: <button type="button">New</button> }, panes[1]!] as typeof panes;
    const screen = await renderAgainIn(plain, view({ panes: withButton, layout: {} }));
    (screen.getByRole('button', { name: 'New' }).element() as HTMLElement).focus();
    await screen.rerender(view({ panes: withButton, layout: { folded: ['folders'] } }));
    await expect.poll(() => document.activeElement).toBe(slots('split-pane')[1]);
  });

  test('works on a phone with a pane that was folded on a wide window', async () => {
    const onNew = vi.fn();
    const withButton = [
      {
        ...panes[0]!,
        children: (
          <button type="button" onClick={onNew}>
            New
          </button>
        ),
      },
      panes[1]!,
    ] as typeof panes;
    const screen = await renderAgainIn(
      plain,
      view({ panes: withButton, defaultLayout: { folded: ['folders'] }, shown: 'folders' }, 360),
    );
    await screen.getByRole('button', { name: 'New' }).click();
    expect(onNew).toHaveBeenCalledOnce();
    // The app shows another one, as with a new address.
    await screen.rerender(view({ panes: withButton, shown: 'mail' }, 360));
    expect(slots('split-pane').map((pane) => pane.checkVisibility({ visibilityProperty: true }))).toEqual([
      false,
      true,
    ]);
    expect(document.activeElement).toBe(slots('split-pane')[1]);
    // What a pane keeps on a wide window is more than there is here.
    await screen.rerender(
      view({ panes: [withButton[0], { id: 'mail', label: 'Mail', min: 500, children: '' }], shown: 'mail' }, 360),
    );
    expect(widths()[1]).toBe(360);
    await screen.rerender(view({ panes: withButton, shown: 'gone' }, 360));
    expect(slots('split-pane').map((pane) => pane.checkVisibility({ visibilityProperty: true }))).toEqual([
      true,
      false,
    ]);
  });

  test('takes no focus on a wide window when the app shows another pane', async () => {
    const screen = await renderAgainIn(plain, view({ shown: 'folders' }));
    await screen.rerender(view({ shown: 'mail' }));
    expect(document.activeElement).toBe(document.body);
    expect(slots('split-pane').map((pane) => pane.checkVisibility({ visibilityProperty: true }))).toEqual([true, true]);
    expect(screen.getByRole('button', { name: 'Back' }).elements()).toHaveLength(0);
  });

  test('scrolls a pane between its header and footer, and lets a flush one do that itself', async () => {
    const long = <div style={{ height: 2000 }}>Long</div>;
    const screen = await renderIn(
      plain,
      view({
        panes: [
          { id: 'a', label: 'A', size: 'sm', header: 'Above', footer: 'Below', children: long },
          false,
          { id: 'b', label: 'B', flush: true, children: <div data-testid="own" style={{ height: '100%' }} /> },
          null,
        ],
      }),
    );
    const [scrolls, flush] = slots('split-pane-body');
    expect(slots('split-pane')).toHaveLength(2);
    expect(scrolls!.scrollHeight).toBeGreaterThan(1900);
    // People without a pointer scroll it with the arrow keys.
    await expect.poll(() => scrolls!.tabIndex).toBe(0);
    expect(slot('split-pane-footer').getBoundingClientRect().bottom).toBeLessThanOrEqual(301);
    expect(flush!.hasAttribute('tabindex')).toBe(false);
    expect(screen.getByTestId('own').element().getBoundingClientRect().height).toBe(300);
    await expect.element(screen.getByRole('region', { name: 'B' })).toBeVisible();
  });

  test('passes on what the app gives', async () => {
    const ref = vi.fn();
    await renderIn(plain, view({ ref, id: 'panes', className: 'mine', 'aria-label': 'Mail' }));
    expect(ref).toHaveBeenCalledWith(slot('split-view'));
    expect(slot('split-view')).toMatchObject({ id: 'panes', className: 'mine', ariaLabel: 'Mail' });
  });

  test('has panes in panes, each with its own size', async () => {
    const inner = (
      <SplitView
        panes={[
          { id: 'x', label: 'X', size: 'sm', children: 'x' },
          { id: 'y', label: 'Y', children: 'y' },
        ]}
      />
    );
    await renderIn(
      plain,
      view(
        {
          defaultLayout: { sizes: { outer: 700 } },
          panes: [
            { id: 'outer', label: 'Outer', size: 'sm', flush: true, children: inner },
            { id: 'rest', label: 'Rest', children: 'r' },
          ],
        },
        1000,
      ),
    );
    expect(widths()[0]).toBe(700);
    expect(widths()[1]).toBe(240);
  });
});

test('has no style in the HTML of a server, which a strict content policy blocks', () => {
  const html = renderToString(
    <DesignProvider design={designs[0]}>{view({ defaultLayout: { sizes: { folders: 200 } } })}</DesignProvider>,
  );
  expect([...html.matchAll(/data-slot="split[^>]*style=/g)]).toHaveLength(0);
  expect(html).toContain('split-pane');
});
