import { Button, Tooltip } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

describe.each(designs)('Tooltip in $id', (design) => {
  test('opens on focus at once, and closes with Escape', async () => {
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <Tooltip content="Leaves at 23:10" onOpenChange={onOpenChange}>
        <Button>Night boat</Button>
      </Tooltip>,
    );
    const button = screen.getByRole('button', { name: 'Night boat' });
    await expect.element(button).toHaveAccessibleDescription('Leaves at 23:10');
    await pressTab();
    await expect.element(button).toHaveFocus();
    await expect.poll(() => slots('tooltip').length).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('tooltip').length).toBe(0);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  test('waits as long as the design says on hover', async () => {
    const screen = await renderIn(
      design,
      <Tooltip content="Leaves at 23:10">
        <Button>Night boat</Button>
      </Tooltip>,
    );
    const { delay } = design.options.tooltip;
    const started = performance.now();
    await screen.getByRole('button').hover();
    await expect.poll(() => slots('tooltip').length, { timeout: delay + 2000 }).toBe(1);
    expect(performance.now() - started).toBeGreaterThanOrEqual(delay);
    await userEvent.unhover(screen.getByRole('button'));
    await expect.poll(() => slots('tooltip').length).toBe(0);
  });

  test('explains a disabled button too', async () => {
    const screen = await renderIn(
      design,
      <Tooltip content="Only the harbour office can do this">
        <Button disabled>Cancel crossing</Button>
      </Tooltip>,
    );
    await pressTab();
    await expect.element(screen.getByRole('button')).toHaveFocus();
    await expect.poll(() => slot('tooltip').textContent).toBe('Only the harbour office can do this');
  });

  test.each([
    ['⌘⇧P', ['⌘', '⇧', 'P']],
    ['Ctrl+Shift+K', ['Ctrl', 'Shift', 'K']],
    // A plus can be a key too.
    ['Ctrl++', ['Ctrl', '+']],
    ['⌘+', ['⌘', '+']],
  ])('has a part for each key of %s', async (shortcut, keys) => {
    await renderIn(
      design,
      <Tooltip content="Print" shortcut={shortcut} open>
        <Button>Print</Button>
      </Tooltip>,
    );
    await expect.poll(() => slots('tooltip-key').map((key) => key.textContent)).toEqual(keys);
    expect(slot('tooltip-shortcut').textContent).toBe(shortcut);
  });

  test('stays away while it is disabled', async () => {
    const screen = await renderIn(
      design,
      <Tooltip content="Leaves at 23:10" disabled>
        <Button>Night boat</Button>
      </Tooltip>,
    );
    await pressTab();
    await settle(200);
    expect(slots('tooltip')).toHaveLength(0);
    await expect.element(screen.getByRole('button')).not.toHaveAttribute('aria-description');
  });
});
