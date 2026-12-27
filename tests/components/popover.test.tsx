import { Button, Popover, PopoverClose, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Popover in $id', (design) => {
  test('opens with the keyboard, takes the focus and gives it back', async () => {
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <Popover
        trigger={<Button>Filter</Button>}
        title="Show crossings"
        description="Until you change it."
        footer={<PopoverClose>Done</PopoverClose>}
        onOpenChange={onOpenChange}
      >
        <TextField aria-label="Port" />
      </Popover>,
    );
    await pressTab();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('dialog', { name: 'Show crossings' })).toBeVisible();
    await expect.element(page.getByRole('textbox', { name: 'Port' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('popover').length).toBe(0);
    await expect.element(screen.getByRole('button', { name: 'Filter' })).toHaveFocus();
    await screen.getByRole('button', { name: 'Filter' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.poll(() => slots('popover').length).toBe(0);
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  test('stays in the window with a long text, which scrolls', async () => {
    await renderIn(
      design,
      <Popover trigger={<Button>Log</Button>} aria-label="Log" defaultOpen>
        {Array.from({ length: 200 }, (_, index) => (
          <p key={index}>Line {index}</p>
        ))}
      </Popover>,
    );
    await expect.poll(() => slots('popover-body').length).toBe(1);
    await expect.poll(() => slot('popover').getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
    const body = slot('popover-body');
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    // Nothing in it can get the focus, so the keyboard scrolls the text itself.
    await expect.poll(() => body.tabIndex).toBe(0);
  });
});
