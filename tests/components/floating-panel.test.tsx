import { Button, createToastQueue, FloatingPanel, Toaster } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settleSize, slot } from '../support/render';

describe.each(designs)('FloatingPanel in $id', (design) => {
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
