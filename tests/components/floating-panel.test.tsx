import { Button, createToastQueue, FloatingPanel, Toaster } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settleSize, slot } from '../support/render';

describe.each(designs)('FloatingPanel in $id', (design) => {
  test('ignores a collapsed selection and selected words inside the panel', async () => {
    await page.viewport(900, 600);
    const screen = await renderIn(
      design,
      <>
        <p style={{ margin: '100px 0 0 150px', width: 'max-content' }}>Anchor words</p>
        <FloatingPanel title="Cargo" defaultOpen anchor="selection">
          <p style={{ width: 'max-content' }}>Inside words</p>
          <input aria-label="Panel field" />
        </FloatingPanel>
      </>,
    );
    await screen.getByText('Anchor words').dblClick();
    const panel = slot('floating-panel');
    await expect.poll(() => panel.getBoundingClientRect().left).toBeGreaterThan(100);
    const before = panel.getBoundingClientRect().left;
    await screen.getByRole('textbox').click();
    await settleSize();
    expect(panel.getBoundingClientRect().left).toBeCloseTo(before);
    await screen.getByText('Inside words').dblClick();
    await settleSize();
    expect(panel.getBoundingClientRect().left).toBeCloseTo(before);
  });

  test('leaves Escape on the page alone and restores focus on a controlled close', async () => {
    function Example(): React.ReactElement {
      const [open, setOpen] = React.useState(true);
      return (
        <>
          <Button>Page action</Button>
          <FloatingPanel title="Cargo" open={open} onOpenChange={setOpen}>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </FloatingPanel>
        </>
      );
    }
    const screen = await renderIn(design, <Example />);
    const action = screen.getByRole('button', { name: 'Page action' });
    (action.element() as HTMLElement).focus();
    await userEvent.keyboard('{Escape}');
    await expect.element(screen.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{F6}');
    const done = screen.getByRole('button', { name: 'Done' });
    (done.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => screen.getByRole('dialog').query()).toBeNull();
    await expect.element(action).toHaveFocus();
  });

  test('RTL pointer resize keeps the right edge in place', async () => {
    await page.viewport(900, 600);
    const screen = await renderIn(
      design,
      <FloatingPanel defaultOpen title="Cargo" defaultPosition={{ x: 220, y: 150 }} resizable>
        Manifest
      </FloatingPanel>,
      { direction: 'rtl' },
    );
    const panel = slot('floating-panel');
    const before = panel.getBoundingClientRect();
    const handle = screen.getByRole('button', { name: 'Resize Cargo' }).element().getBoundingClientRect();
    const x = handle.left + handle.width / 2;
    const y = handle.top + handle.height / 2;
    await commands.pointer('move', x, y);
    await commands.pointer('down');
    try {
      await commands.pointer('move', x - 60, y);
    } finally {
      await commands.pointer('up');
    }
    await expect.poll(() => panel.getBoundingClientRect().left).toBeCloseTo(before.left - 60);
    expect(panel.getBoundingClientRect().right).toBeCloseTo(before.right);
  });
  test('F6 goes from the page through the panels and toasts, then back', async () => {
    const queue = createToastQueue();
    const screen = await renderIn(
      design,
      <>
        <Toaster queue={queue} />
        <Button>Page field</Button>
        <FloatingPanel title="Cargo" defaultOpen>
          Manifest
        </FloatingPanel>
        <FloatingPanel title="People" defaultOpen>
          Passenger list
        </FloatingPanel>
      </>,
    );
    queue('Crossing saved', { duration: 'stay' });
    await expect.element(screen.getByText('Crossing saved')).toBeVisible();
    const pageField = screen.getByRole('button', { name: 'Page field' });
    (pageField.element() as HTMLElement).focus();
    await userEvent.keyboard('{F6}');
    await expect.element(screen.getByRole('button', { name: 'Move Cargo' })).toHaveFocus();
    await userEvent.keyboard('{F6}');
    await expect.element(screen.getByRole('button', { name: 'Move People' })).toHaveFocus();
    await userEvent.keyboard('{F6}');
    expect(slot('toast-viewport')).toBe(document.activeElement);
    await userEvent.keyboard('{F6}');
    await expect.element(pageField).toHaveFocus();
    await userEvent.keyboard('{Shift>}{F6}{/Shift}');
    expect(slot('toast-viewport')).toBe(document.activeElement);
    await userEvent.keyboard('{Shift>}{F6}{/Shift}');
    await expect.element(screen.getByRole('button', { name: 'Move People' })).toHaveFocus();
  });

  test('requests changes without moving a controlled position', async () => {
    await page.viewport(720, 600);
    const change = vi.fn();
    const openChange = vi.fn();
    const view = (open: boolean): React.ReactElement => (
      <FloatingPanel
        title="Cargo"
        open={open}
        onOpenChange={openChange}
        position={{ x: 40, y: 80 }}
        onPositionChange={change}
        trigger={<Button>Cargo panel</Button>}
      >
        Manifest
      </FloatingPanel>
    );
    const screen = await renderAgainIn(design, view(false));
    await screen.getByRole('button', { name: 'Cargo panel' }).click();
    expect(openChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('dialog').query()).toBeNull();
    await screen.rerender(view(true));
    const move = screen.getByRole('button', { name: 'Move Cargo' });
    (move.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(change).toHaveBeenLastCalledWith({ x: 48, y: 80 });
    await expect.poll(() => slot('floating-panel').getBoundingClientRect().left).toBeCloseTo(40);
  });

  test('leaves the page working, swaps focus with F6, and moves and resizes inside the window', async () => {
    await page.viewport(720, 600);
    const clicked = vi.fn();
    const moved = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Button onClick={clicked}>Page action</Button>
        <FloatingPanel
          title="Crossing"
          defaultOpen
          defaultPosition={{ x: 210, y: 170 }}
          resizable
          minimizable
          onPositionChange={moved}
        >
          <Button>Panel action</Button>
        </FloatingPanel>
      </>,
      { direction: 'rtl' },
    );
    const action = screen.getByRole('button', { name: 'Page action' });
    await action.click();
    expect(clicked).toHaveBeenCalledOnce();
    (action.element() as HTMLElement).focus();
    await userEvent.keyboard('{F6}');
    const move = screen.getByRole('button', { name: 'Move Crossing', exact: true });
    await expect.element(move).toHaveFocus();
    const panel = slot('floating-panel');
    const first = panel.getBoundingClientRect();
    await userEvent.dragAndDrop(move, action);
    await expect.poll(() => panel.getBoundingClientRect().left).toBeGreaterThan(first.left);
    const before = panel.getBoundingClientRect();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => panel.getBoundingClientRect().left).toBeCloseTo(before.left - 8);
    expect(moved).toHaveBeenCalled();
    const resize = screen.getByRole('button', { name: 'Resize Crossing' });
    (resize.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => panel.getBoundingClientRect().width).toBeCloseTo(before.width + 8);
    await userEvent.keyboard('{F6}');
    await expect.element(action).toHaveFocus();
    await page.viewport(320, 320);
    await settleSize();
    const clamp = panel.getBoundingClientRect();
    expect(clamp.left).toBeGreaterThanOrEqual(0);
    expect(clamp.right).toBeLessThanOrEqual(321);
    expect(clamp.bottom).toBeLessThanOrEqual(321);
    await screen.getByRole('button', { name: 'Minimize panel' }).click();
    expect(screen.getByRole('button', { name: 'Panel action' }).query()).toBeNull();
    await screen.getByRole('button', { name: 'Restore panel' }).click();
    await expect.element(screen.getByRole('button', { name: 'Panel action' })).toBeVisible();
  });
});
