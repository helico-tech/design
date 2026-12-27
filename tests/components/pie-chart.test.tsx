import { PieChart, type PieChartProps } from '@helico-tech/ui/chart';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { isShown, renderAgainIn, renderIn, slot, slots } from '../support/render';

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

describe('PieChart', () => {
  const one = packagedDesigns[0]!;
  const chart = (props: Partial<PieChartProps> = {}): React.ReactElement => (
    <div style={{ width: 320 }}>
      <PieChart label="Tickets" title="Kind" valueLabel="Sold" slices={slices} {...props} />
    </div>
  );
  const colors = (): (string | undefined)[] => slots('chart-series').map(({ dataset }) => dataset['color']);
  const labels = (): string[] => slots('chart-legend-label').map((label) => label.textContent);
  const spoken = (): string => document.querySelector('[data-slot="chart"] [aria-live]')?.textContent ?? '';

  test('the smallest go into the rest, wherever they stand', async () => {
    const mixed = [2, 40, 3, 30, 20].map((value, index) => ({ id: `s${index}`, label: `Kind ${index}`, value }));
    await renderIn(one, chart({ slices: mixed, maxSlices: 4 }));
    expect(labels()).toEqual(['Kind 1', 'Kind 3', 'Kind 4', 'Other']);
  });

  test('a slice keeps its colour when another one is empty, and no large one is as grey as the rest', async () => {
    const screen = await renderAgainIn(one, chart());
    expect(colors()).toEqual(['blue', 'orange', 'teal', 'yellow']);
    await screen.rerender(chart({ slices: slices.map((one_, index) => (index === 1 ? { ...one_, value: 0 } : one_)) }));
    expect(colors()).toEqual(['blue', 'teal', 'yellow']);
    const rising = Array.from({ length: 9 }, (_, index) => ({ id: `s${index}`, label: `${index}`, value: index + 1 }));
    await screen.rerender(chart({ slices: rising }));
    expect(labels()).toEqual(['4', '5', '6', '7', '8', 'Other']);
    expect(new Set(colors()).size).toBe(6);
    expect(colors().at(-1)).toBe('gray');
    await screen.rerender(chart({ slices: [{ ...slices[0]!, color: 'danger' }, slices[1]!] }));
    expect(colors()).toEqual(['danger', 'orange']);
  });

  test('over a name the other slices step back, and nothing can be hidden', async () => {
    const screen = await renderIn(one, chart());
    expect(screen.getByRole('button').elements()).toHaveLength(1);
    await userEvent.hover(slots('chart-legend-item')[2]!);
    expect(slots('chart-series').map(({ dataset }) => dataset['dimmed'])).toEqual(['', '', undefined, '']);
  });

  test('the names stand below it, unless the app wants something else', async () => {
    const screen = await renderAgainIn(one, chart());
    expect(slot('chart').dataset['legend']).toBe('bottom');
    await screen.rerender(chart({ legend: 'top' }));
    expect(slot('chart').dataset['legend']).toBe('top');
  });

  test('a slice is chosen with the keys and said, and the table has amounts and shares', async () => {
    const choose = vi.fn();
    const screen = await renderAgainIn(one, chart({ onSelect: choose, format: { minimumFractionDigits: 1 } }));
    slot('chart-plot').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await vi.waitFor(() => expect(spoken()).toBe('Kind 1: Sold 25.0, Share 25%'));
    await userEvent.keyboard('{Enter}');
    expect(choose).toHaveBeenCalledExactlyOnceWith('s1');
    await screen.rerender(chart({ onSelect: choose, selected: 's1' }));
    await vi.waitFor(() => expect(spoken()).toBe('Kind 1, selected: Sold 25, Share 25%'));
    await screen.getByRole('button', { name: 'View as table' }).click();
    expect(slots('table-row').map((row) => row.textContent)[0]).toBe('Kind 05050%');
  });

  test('goes round with the clock also from right to left, and the left arrow goes on', async () => {
    const choose = vi.fn();
    await renderIn(one, chart({ onSelect: choose }), { direction: 'rtl' });
    const plot = slot('chart-plot');
    const { width, height } = plot.getBoundingClientRect();
    // The first half is the right one, as everywhere.
    await userEvent.click(plot, { position: { x: width / 2 + height * 0.3, y: height / 2 } });
    expect(choose).toHaveBeenLastCalledWith('s0');
    await userEvent.keyboard('{Home}{ArrowLeft}');
    expect(slot('chart-tooltip-title').textContent).toBe('Kind 1');
  });

  test('the pointer beside the disc is at no slice, and the middle is only in a donut', async () => {
    const screen = await renderAgainIn(one, chart({ center: 'All' }));
    const plot = slot('chart-plot');
    await userEvent.hover(plot, { position: { x: 3, y: 3 } });
    expect(slots('chart-tooltip')).toHaveLength(0);
    expect(slots('pie-chart-center')).toHaveLength(0);
    await screen.rerender(chart({ center: 'All', shape: 'donut' }));
    expect(slot('pie-chart').dataset['shape']).toBe('donut');
    expect(slot('pie-chart-center').textContent).toBe('All');
  });

  test('without any amount there is no data', async () => {
    const screen = await renderIn(one, chart({ slices: [{ id: 'a', label: 'A', value: 0 }] }));
    await expect.element(screen.getByText('No data')).toBeVisible();
  });
});
