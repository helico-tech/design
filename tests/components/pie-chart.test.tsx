import { PieChart } from '@helico-tech/ui/chart';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, renderIn, slot, slots } from '../support/render';

const slices = [50, 25, 15, 10].map((value, index) => ({ id: `s${index}`, label: `Kind ${index}`, value }));

describe.each(designs)('PieChart in $id', (design) => {
  test('says how much of the whole, and the rest becomes one', async () => {
    const choose = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 320 }}>
        <PieChart
          label="Tickets"
          title="Kind"
          valueLabel="Sold"
          shape="donut"
          center="100 sold"
          maxSlices={3}
          slices={slices}
          selected="s1"
          onSelect={choose}
        />
      </div>,
    );
    expect(slots('pie-chart-slice').map(({ dataset }) => dataset['selected'])).toEqual([undefined, '', undefined]);
    expect(slots('chart-legend-item').map((item) => item.textContent)).toEqual(['Kind 050%', 'Kind 125%', 'Other25%']);
    expect(isShown(screen.getByText('100 sold'))).toBe(true);
    const disc = slot('pie-chart').getBoundingClientRect();
    expect(disc.width).toBeCloseTo(disc.height, 0);
    const plot = slot('chart-plot');
    const { width, height } = plot.getBoundingClientRect();
    // At three o'clock.
    await userEvent.click(plot, { position: { x: width / 2 + height * 0.4, y: height / 2 } });
    expect(choose).toHaveBeenCalledExactlyOnceWith('s0');
    await userEvent.keyboard('{End}');
    expect(slot('chart-tooltip').textContent).toBe('OtherSold25Share25%');
    // "Other" is no slice of the app.
    await userEvent.keyboard('{Enter}');
    expect(choose).toHaveBeenCalledOnce();
  });
});
