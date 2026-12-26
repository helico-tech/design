import { Toggle } from '@helico-tech/ui';
import { createRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

const pin = <svg viewBox="0 0 16 16" />;

describe.each(designs)('Toggle in $id', (design) => {
  test('stays down after a click, Space and Enter, and its name stays the same', async () => {
    const onPressedChange = vi.fn();
    const screen = await renderIn(design, <Toggle label="Keep on top" onPressedChange={onPressedChange} />);
    const toggle = screen.getByRole('button', { name: 'Keep on top', exact: true });
    await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
    await userEvent.keyboard('{Enter}');
    await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(onPressedChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  test('starts down when it should, and keeps the state of a parent that says no', async () => {
    const onPressedChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Toggle label="Late" defaultPressed />
        <Toggle label="Pin" pressed={false} onPressedChange={onPressedChange} />
      </>,
    );
    await expect.element(screen.getByRole('button', { name: 'Late' })).toHaveAttribute('aria-pressed', 'true');
    const refused = screen.getByRole('button', { name: 'Pin' });
    await refused.click();
    expect(onPressedChange.mock.calls).toEqual([[true]]);
    await expect.element(refused).toHaveAttribute('aria-pressed', 'false');
  });

  test('has its label in a tooltip when only the icon shows, and no tooltip beside its words', async () => {
    const screen = await renderIn(
      design,
      <>
        <Toggle label="Pin" icon={pin} />
        <Toggle label="Late" icon={pin} showLabel />
      </>,
    );
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Pin', exact: true })).toHaveFocus();
    await expect.poll(() => slots('tooltip').map((tooltip) => tooltip.textContent)).toEqual(['Pin']);
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Late', exact: true })).toHaveFocus();
    await expect.poll(() => slots('tooltip')).toHaveLength(0);
    await settle(700);
    expect(slots('tooltip')).toHaveLength(0);
  });

  test('is as wide as it is high with only an icon', async () => {
    await renderIn(
      design,
      <>
        {(['xs', 'sm', 'md', 'lg'] as const).map((size) => (
          <Toggle key={size} label={size} icon={pin} size={size} />
        ))}
      </>,
    );
    const boxes = slots('toggle').map((toggle) => toggle.getBoundingClientRect());
    for (const { width, height } of boxes) expect(width).toBeCloseTo(height, 1);
  });

  test('that is disabled does nothing', async () => {
    const onPressedChange = vi.fn();
    const screen = await renderIn(design, <Toggle label="Pin" disabled onPressedChange={onPressedChange} />);
    const toggle = screen.getByRole('button', { name: 'Pin' });
    await expect.element(toggle).toBeDisabled();
    await toggle.click({ force: true });
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  test('passes on a ref and what it does not know', async () => {
    const ref = createRef<HTMLButtonElement>();
    await renderIn(design, <Toggle ref={ref} label="Pin" icon={pin} data-tool="pin" />);
    expect(ref.current).toBe(slot('toggle'));
    expect(ref.current?.dataset['tool']).toBe('pin');
  });
});
