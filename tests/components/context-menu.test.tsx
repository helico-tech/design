import { ContextMenu, MenuItem } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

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
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(() => slots('menu').length).toBe(0);
    expect(onPrint).toHaveBeenCalledTimes(1);
  });
});
