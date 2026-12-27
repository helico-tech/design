import { InfoTip, Link } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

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
    await userEvent.hover(slot('info-tip'));
    await settle(300);
    expect(slots('popover')).toHaveLength(0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('popover').length).toBe(1);
    // Nothing in it to go to, so a screen reader reads the panel, and Escape goes back.
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('popover').length).toBe(0);
    expect(document.activeElement).toBe(slot('info-tip'));
  });

  test('passes on what the app gives, and keeps its own name', async () => {
    const onClick = vi.fn();
    await renderIn(
      design,
      <InfoTip label="Berth" side="inline-end" id="berth" data-test="yes" onClick={onClick} style={{ margin: 200 }}>
        Where the ship lies.
      </InfoTip>,
      { strings: { explain: 'Was ist {name}?' } },
    );
    const button = page.getByRole('button', { name: 'Was ist Berth?' });
    await button.click();
    await expect.poll(() => slot('popover').dataset['side']).toBe('inline-end');
    expect(slot('popover').dataset['size']).toBe('sm');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(slot('info-tip').id).toBe('berth');
    expect(slot('info-tip').dataset['test']).toBe('yes');
    expect(slot('info-tip').hasAttribute('data-popup-open')).toBe(true);
  });

  test('is large enough to press, and small enough for a line of text', async () => {
    const line = (tip: React.ReactNode): React.ReactElement => (
      <div data-testid="line" style={{ padding: 40, font: '16px/24px monospace' }}>
        Berth {tip} two
      </div>
    );
    const screen = await renderAgainIn(design, line(null));
    const height = (): number => screen.getByTestId('line').element().getBoundingClientRect().height;
    const before = height();
    await screen.rerender(line(<InfoTip label="Berth">Where the ship lies.</InfoTip>));
    expect(height()).toBeLessThanOrEqual(before + 1);
    const { left, top, width } = slot('info-tip').getBoundingClientRect();
    const middle = [left + width / 2, top + slot('info-tip').getBoundingClientRect().height / 2] as const;
    for (const [x, y] of [
      [-11, 0],
      [11, 0],
      [0, -11],
      [0, 11],
    ] as const)
      expect(slot('info-tip').contains(document.elementFromPoint(middle[0] + x, middle[1] + y)), `${x} ${y}`).toBe(
        true,
      );
  });
});
