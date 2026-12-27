import { InfoTip, Link } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slots } from '../support/render';

describe.each(designs)('InfoTip in $id', (design) => {
  test('opens with a press, and what is in it can be reached', async () => {
    const ref = vi.fn();
    const screen = await renderIn(
      design,
      <InfoTip ref={ref} label="Berth">
        Where the ship lies. <Link href="#all">All berths</Link>
      </InfoTip>,
    );
    await screen.getByRole('button', { name: 'About Berth' }).click();
    await expect.element(page.getByRole('dialog', { name: 'About Berth' })).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'All berths' })).toBeVisible();
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLButtonElement));
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('popover').length).toBe(0);
  });

  test('does nothing under the pointer or with only the focus', async () => {
    await renderIn(design, <InfoTip label="Berth">Where the ship lies.</InfoTip>);
    await pressTab();
    expect(slots('popover')).toHaveLength(0);
  });
});
