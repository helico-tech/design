import { Stat, StatGroup } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('Stat in $id', (design) => {
  test('up is not always good, and the change is said with what it is against', async () => {
    await renderIn(
      design,
      <StatGroup label="Week">
        <Stat label="Bookings" value={1200} change={0.12} better="up" period="last week" />
        <Stat label="Late" value={3} change={0.5} better="down" period="last week" />
        <Stat label="Ships" value={null} change={-0.1} />
        <Stat label="Same" value={1} change={0} better="up" />
        <Stat label="Unknown" value={1} change={null} />
      </StatGroup>,
    );
    expect(slots('stat-change').map(({ dataset }) => [dataset['tone'], dataset['direction']])).toEqual([
      ['success', 'up'],
      ['danger', 'up'],
      ['neutral', 'down'],
      ['neutral', 'flat'],
    ]);
    expect(slots('stat-change')[0]!.querySelector('[data-visually-hidden]')!.textContent).toBe(
      '+12% against last week',
    );
    expect(slots('stat-value')[2]!.textContent).toContain('No value');
  });

  test('the whole tile is a button, and the explanation in it another one', async () => {
    const press = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 200 }}>
        <Stat label="Bookings" value={1200} info="Counted at noon." selected onClick={press} />
      </div>,
    );
    const button = screen.getByRole('button', { name: 'Bookings', exact: true });
    expect(button.element().getAttribute('aria-pressed')).toBe('true');
    const { width, height } = slot('stat').getBoundingClientRect();
    await userEvent.click(slot('stat'), { position: { x: width - 4, y: height - 4 } });
    expect(press).toHaveBeenCalledOnce();
    await userEvent.click(slot('info-tip'));
    expect(press).toHaveBeenCalledOnce();
    await expect.element(screen.getByText('Counted at noon.')).toBeVisible();
  });
});
