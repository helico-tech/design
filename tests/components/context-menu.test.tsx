import { Button, ContextMenu, MenuItem, MenuSub } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settle, slot, slots } from '../support/render';

describe.each(designs)('ContextMenu in $id', (design) => {
  test('opens with the other button, with the items of a menu', async () => {
    const onPrint = vi.fn();
    const screen = await renderIn(
      design,
      <ContextMenu items={<MenuItem onClick={onPrint}>Print</MenuItem>} aria-label="Crossing">
        SK 112
      </ContextMenu>,
    );
    await screen.getByText('SK 112').click({ button: 'right' });
    await expect.element(page.getByRole('menuitem', { name: 'Print' })).toBeVisible();
    expect(slot('context-menu').hasAttribute('data-popup-open')).toBe(true);
    expect(slot('context-menu').getAttribute('aria-label')).toBe('Crossing');
    await expect.poll(() => slot('menu').contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(page.getByRole('menuitem', { name: 'Print' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('menu').length).toBe(0);
    expect(onPrint).toHaveBeenCalledTimes(1);
  });

  test('opens beside what the keyboard is on, and gives the focus back', async () => {
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <ContextMenu items={<MenuItem>Print</MenuItem>} onOpenChange={onOpenChange}>
        <Button>SK 112</Button>
      </ContextMenu>,
    );
    const button = screen.getByRole('button', { name: 'SK 112' });
    (button.element() as HTMLElement).focus();
    // What a browser sends for the menu key and Shift+F10: a Mac has neither, so a test there cannot press them.
    const { left, bottom } = button.element().getBoundingClientRect();
    const place = { bubbles: true, cancelable: true, clientX: left, clientY: bottom };
    button.element().dispatchEvent(new MouseEvent('contextmenu', place));
    await expect.element(page.getByRole('menuitem', { name: 'Print' })).toBeVisible();
    await expect.poll(() => slot('menu').contains(document.activeElement)).toBe(true);
    const menu = slot('menu').getBoundingClientRect();
    expect(Math.abs(menu.left - left)).toBeLessThan(20);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('menu').length).toBe(0);
    await expect.element(button).toHaveFocus();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(slot('context-menu').hasAttribute('data-popup-open')).toBe(false);
  });

  test('a fast Escape closes it, and the next keys are for what people open then', async () => {
    const screen = await renderIn(
      design,
      <>
        <ContextMenu items={<MenuItem>Print</MenuItem>}>SK 112</ContextMenu>
        <input aria-label="Search" />
      </>,
    );
    const press = (key: string): KeyboardEvent => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      document.activeElement!.dispatchEvent(event);
      return event;
    };
    const search = screen.getByRole('textbox', { name: 'Search' }).element() as HTMLElement;
    const wasHeld = await new Promise<boolean[]>((done) => {
      const seen = new MutationObserver(() => {
        if (slots('menu').length === 0) return;
        seen.disconnect();
        // The menu is there, and does not have the focus yet.
        const first = press('Escape').defaultPrevented;
        search.focus();
        done([first, press('a').defaultPrevented]);
      });
      seen.observe(document.body, { childList: true, subtree: true });
      screen
        .getByText('SK 112')
        .element()
        .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    });
    expect(wasHeld).toEqual([true, false]);
    await expect.poll(() => slots('menu').length).toBe(0);
    expect(document.activeElement).toBe(search);
  });

  test('is the element of the app, with all that it has', async () => {
    const [ref, onClick] = [vi.fn(), vi.fn()];
    await renderIn(
      design,
      <ul>
        <ContextMenu
          render={<li />}
          ref={ref}
          id="row"
          data-test="yes"
          onClick={onClick}
          items={<MenuItem>Print</MenuItem>}
        >
          SK 112
        </ContextMenu>
      </ul>,
    );
    const part = slot('context-menu');
    expect([part.tagName, part.id, part.dataset['test']]).toEqual(['LI', 'row', 'yes']);
    expect(ref).toHaveBeenCalledWith(part);
    await page.getByText('SK 112').click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(slots('menu')).toHaveLength(0);
  });

  test('leaves the menu of the browser when it is disabled', async () => {
    await renderIn(
      design,
      <ContextMenu disabled items={<MenuItem>Print</MenuItem>}>
        SK 112
      </ContextMenu>,
    );
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    page.getByText('SK 112').element().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    await settle();
    expect(slots('menu')).toHaveLength(0);
  });

  test('stays in a small window, with a menu in it that opens to the left in a language from right to left', async () => {
    await page.viewport(1100, 400);
    await renderIn(
      design,
      <ContextMenu
        items={
          <MenuSub label="Move to">
            <MenuItem>Berth 1</MenuItem>
          </MenuSub>
        }
      >
        SK 112
      </ContextMenu>,
      { direction: 'rtl' },
    );
    await page.getByText('SK 112').click({ button: 'right' });
    await expect.poll(() => slots('menu').length).toBe(1);
    await expect.poll(() => slot('menu').contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(page.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(page.getByRole('menuitem', { name: 'Berth 1' })).toHaveFocus();
    const [first, second] = slots('menu').map((menu) => menu.getBoundingClientRect());
    expect(second!.left).toBeLessThan(first!.left);
    expect(first!.right).toBeLessThanOrEqual(1100);
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => slots('menu').length).toBe(1);
  });

  test('the keyboard goes on behind a row that its menu takes away', async () => {
    function Ships(): React.ReactElement {
      const [ships, setShips] = React.useState(['Tern', 'Gull', 'Eider']);
      return (
        <main>
          {ships.map((ship) => (
            <ContextMenu
              key={ship}
              items={<MenuItem onClick={() => setShips(ships.filter((one) => one !== ship))}>Delete</MenuItem>}
            >
              <Button>{ship}</Button>
            </ContextMenu>
          ))}
        </main>
      );
    }
    await renderIn(design, <Ships />);
    const press = async (ship: string): Promise<void> => {
      const button = page.getByRole('button', { name: ship }).element() as HTMLElement;
      button.focus();
      const { left, bottom } = button.getBoundingClientRect();
      const place = { bubbles: true, cancelable: true, clientX: left, clientY: bottom };
      button.dispatchEvent(new MouseEvent('contextmenu', place));
      await expect.poll(() => slots('menu').length).toBe(1);
      await expect.poll(() => slot('menu').contains(document.activeElement)).toBe(true);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await expect.poll(() => slots('menu').length).toBe(0);
    };
    await press('Gull');
    await expect.element(page.getByRole('button', { name: 'Eider' })).toHaveFocus();
    await press('Eider');
    await expect.element(page.getByRole('button', { name: 'Tern' })).toHaveFocus();
  });
});
