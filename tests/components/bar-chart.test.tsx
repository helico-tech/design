import { BarChart, type BarChartProps } from '@helico-tech/ui/chart';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderAgainIn, renderIn, settle, settleSize, slot, slots } from '../support/render';

function Chart(props: Partial<BarChartProps>): React.ReactElement {
  return (
    <div style={{ width: 400 }}>
      <BarChart
        label="Bookings"
        title="Route"
        names={['Norvik', 'Skarholm', 'Tarnby']}
        series={[
          { id: 'a', label: 'New', values: [10, null, -5] },
          { id: 'b', label: 'Moved', values: [20, 5, 15] },
        ]}
        {...props}
      />
    </div>
  );
}
const boxes = (): DOMRect[] => slots('bar-chart-bar').map((bar) => bar.getBoundingClientRect());

describe.each(designs)('BarChart in $id', (design) => {
  test('bars stand beside each other, begin at zero, and a missing one is not there', async () => {
    await renderIn(design, <Chart />);
    const [first, below, second, , third] = boxes();
    expect(boxes()).toHaveLength(5);
    expect(second!.height / first!.height).toBeCloseTo(2, 1);
    expect(second!.left).toBeGreaterThanOrEqual(first!.right - 1);
    expect(below!.top).toBeCloseTo(first!.bottom, 0);
    expect(third!.bottom).toBeCloseTo(first!.bottom, 0);
  });

  test('sideways the names go down and the bars to the right', async () => {
    await renderIn(design, <Chart orientation="horizontal" stacked />);
    const [first, below, second] = boxes();
    expect(second!.left).toBeCloseTo(first!.right, 0);
    expect(below!.right).toBeCloseTo(first!.left, 0);
    expect(below!.top).toBeGreaterThan(first!.bottom);
    slot('chart-plot').focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(slot('chart-tooltip-title').textContent).toBe('Skarholm');
  });

  test('a name can be chosen, by pointer and by key', async () => {
    const choose = vi.fn();
    await renderIn(design, <Chart selected={2} onSelect={choose} />);
    expect(slots('bar-chart-bar').filter(({ dataset }) => dataset['selected'] === '')).toHaveLength(2);
    const { width } = slot('chart-plot').getBoundingClientRect();
    await userEvent.click(slot('chart-plot'), { position: { x: width / 2, y: 10 } });
    expect(choose).toHaveBeenLastCalledWith(1);
    await userEvent.keyboard('{Home}{Enter}');
    expect(choose).toHaveBeenLastCalledWith(0);
  });
});

/** Numbers stand in the chart and not on each other. */
function expectReadable(): void {
  const chart = slot('chart').getBoundingClientRect();
  const all = slots('bar-chart-value').map((value) => value.getBoundingClientRect());
  for (const [index, box] of all.entries()) {
    expect(box.left).toBeGreaterThanOrEqual(chart.left - 1);
    expect(box.right).toBeLessThanOrEqual(chart.right + 1);
    const over = all.slice(index + 1).filter((other) => {
      const [width, height] = [
        Math.min(box.right, other.right) - Math.max(box.left, other.left),
        Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top),
      ];
      return width > 1 && height > 1;
    });
    expect(over).toHaveLength(0);
  }
}

describe.each(designs)('numbers at the bars in $id', (design) => {
  const amounts = [{ id: 'a', label: 'A', values: [100_000, 72_500, -40_000] }];

  test.each(['horizontal', 'vertical'] as const)('have room at the end of the longest bar, %s', async (orientation) => {
    await renderIn(design, <Chart showValues orientation={orientation} series={amounts} />);
    slot('chart').parentElement!.style.width = '320px';
    await settleSize();
    expect(slots('bar-chart-value').map((value) => value.textContent)).toEqual(['100,000', '72,500', '-40,000']);
    expectReadable();
    const plot = slot('chart-plot').getBoundingClientRect();
    for (const value of slots('bar-chart-value')) {
      const box = value.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(plot.top - 1);
      expect(box.right).toBeLessThanOrEqual(plot.right + 1);
      expect(box.bottom).toBeLessThanOrEqual(plot.bottom + 1);
      expect(box.left).toBeGreaterThanOrEqual(plot.left - 1);
    }
  });

  test.each([
    ['horizontal', 'ltr'],
    ['horizontal', 'rtl'],
    ['vertical', 'ltr'],
    ['vertical', 'rtl'],
  ] as const)(
    'keeps formatted values at both axis ends in the plot on a phone, %s %s',
    async (orientation, direction) => {
      await renderIn(
        design,
        <div style={{ width: 390 }}>
          <BarChart
            label="Balance"
            title="Route"
            names={['Norvik', 'Skarholm']}
            series={[{ id: 'a', label: 'A', values: [10_000, -10_000] }]}
            showValues
            orientation={orientation}
            min={-10_000}
            max={10_000}
            format={{ style: 'currency', currency: 'USD' }}
          />
        </div>,
        { direction },
      );
      await settleSize();
      const plot = slot('chart-plot').getBoundingClientRect();
      const values = slots('bar-chart-value');
      expect(values.map((value) => value.textContent)).toEqual(['US$10,000.00', '-US$10,000.00']);
      const outside = values.map((value) => {
        expect(value.checkVisibility({ visibilityProperty: true })).toBe(true);
        const box = value.getBoundingClientRect();
        return Math.max(plot.left - box.left, box.right - plot.right, plot.top - box.top, box.bottom - plot.bottom);
      });
      expect(outside.map((value) => Math.max(0, value))).toEqual([0, 0]);
    },
  );

  test('omits a number that cannot fit beside its bar, but keeps it in the tooltip', async () => {
    await renderIn(
      design,
      <Chart
        showValues
        orientation="horizontal"
        series={[{ id: 'a', label: 'A', values: [10_000, -10_000] }]}
        format={{ minimumFractionDigits: 40 }}
      />,
    );
    slot('chart').parentElement!.style.width = '390px';
    await settleSize();
    expect(
      slots('bar-chart-value').filter((value) => value.checkVisibility({ visibilityProperty: true })),
    ).toHaveLength(0);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip-value').textContent).toBe(`10,000.${'0'.repeat(40)}`);
  });

  test('go when the bars are too thin for them', async () => {
    const names = Array.from({ length: 24 }, (_, index) => `Route ${index}`);
    await renderIn(
      design,
      <Chart
        showValues
        names={names}
        series={[{ id: 'a', label: 'A', values: names.map((_, index) => 90_000 + index) }]}
      />,
    );
    await settle();
    expect(slots('bar-chart-bar')).toHaveLength(24);
    expect(slots('bar-chart-value')).toHaveLength(0);
  });
});

describe('BarChart', () => {
  const one = packagedDesigns[0]!;
  const spoken = (): string => document.querySelector('[data-slot="chart"] [aria-live]')?.textContent ?? '';

  test('does not write numbers in a pile, and only when asked', async () => {
    const screen = await renderAgainIn(one, <Chart />);
    expect(slots('bar-chart-value')).toHaveLength(0);
    await screen.rerender(<Chart stacked showValues />);
    expect(slots('bar-chart-value')).toHaveLength(0);
  });

  test('writes in the way of the app, at the axis, the bars and the pointer', async () => {
    await renderIn(
      one,
      <Chart
        showValues
        format={{ style: 'unit', unit: 'liter' }}
        series={[{ id: 'a', label: 'A', values: [10, 5, 7] }]}
      />,
    );
    expect(slots('bar-chart-value')[0]!.textContent).toBe('10 l');
    expect(document.querySelector('[data-axis="y"] > [data-slot="chart-axis-label"]')!.textContent).toMatch(/l$/);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip-value').textContent).toBe('10 l');
  });

  test('the ends of the app hold, with zero in them, and a longer bar stops at the edge', async () => {
    await renderIn(
      one,
      <Chart min={5} max={10} series={[{ id: 'a', label: 'A', values: [10, 400, -5] }]} showValues />,
    );
    const plot = slot('chart-plot').getBoundingClientRect();
    const [first, second] = boxes();
    expect(first!.bottom).toBeCloseTo(plot.bottom, 0);
    expect(second!.top).toBeGreaterThanOrEqual(plot.top - 0.5);
    // Its number is not there: nothing says where it ends.
    expect(slots('bar-chart-value').map((value) => value.textContent)).not.toContain('400');
  });

  test('a small amount is there to see, and zero is not', async () => {
    await renderIn(one, <Chart series={[{ id: 'a', label: 'A', values: [100_000, 1, 0] }]} />);
    await settle();
    const [, small, zero] = boxes();
    expect(small!.height).toBeGreaterThan(0.9);
    expect(zero!.height).toBe(0);
  });

  test('values without a name have no place', async () => {
    await renderIn(one, <Chart series={[{ id: 'a', label: 'A', values: [1, 2, 3, 4, 5] }]} />);
    expect(boxes()).toHaveLength(3);
  });

  test('a limit makes the axis longer, also when bars lie', async () => {
    const screen = await renderAgainIn(one, <Chart thresholds={[{ value: 90, label: 'Goal' }]} />);
    expect(slot('chart-threshold').dataset['axis']).toBe('y');
    await screen.rerender(<Chart orientation="horizontal" thresholds={[{ value: 90, label: 'Goal' }]} />);
    expect(slot('chart-threshold').dataset['axis']).toBe('x');
    const plot = slot('chart-plot').getBoundingClientRect();
    expect(slot('chart-threshold').getBoundingClientRect().left).toBeGreaterThan(plot.left + plot.width / 2);
  });

  test('the name that people choose is said', async () => {
    function Choosing(): React.ReactElement {
      const [selected, setSelected] = React.useState<number | null>(null);
      return <Chart selected={selected} onSelect={setSelected} />;
    }
    await renderIn(one, <Choosing />);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}{Enter}');
    await vi.waitFor(() => expect(spoken()).toBe('Norvik, selected: New 10, Moved 20'));
  });

  test('lying bars go through their series with left and right', async () => {
    await renderIn(one, <Chart orientation="horizontal" />);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}{ArrowRight}');
    await vi.waitFor(() => expect(spoken()).toBe('Norvik: New 10'));
    expect(slots('chart-series').map(({ dataset }) => dataset['dimmed'])).toEqual([undefined, '']);
  });

  test('from right to left names and series begin at the right, and lying bars grow to the left', async () => {
    const screen = await renderAgainIn(one, <Chart />, { direction: 'rtl' });
    const [first, below, second] = boxes();
    const minus = [...document.querySelectorAll('[data-slot="chart-axis"][data-axis="y"] bdi')].find(
      ({ textContent }) => textContent.startsWith('-'),
    )!;
    // The sign stands before the number: at the left, as in "-5".
    const sign = document.createRange();
    sign.setStart(minus.firstChild!, 0);
    sign.setEnd(minus.firstChild!, 1);
    expect(sign.getBoundingClientRect().left).toBeCloseTo(minus.getBoundingClientRect().left, 0);
    expect(first!.left).toBeGreaterThan(below!.right);
    expect(first!.left).toBeGreaterThanOrEqual(second!.right - 1);
    await screen.rerender(
      <Chart orientation="horizontal" showValues series={[{ id: 'a', label: 'A', values: [9, 5, 7] }]} />,
    );
    const plot = slot('chart-plot').getBoundingClientRect();
    const [bar] = boxes();
    expect(bar!.right).toBeCloseTo(plot.right, 0);
    expect(slots('bar-chart-value')[0]!.getBoundingClientRect().right).toBeLessThanOrEqual(bar!.left + 1);
    expect(slots('bar-chart-value')[0]!.getBoundingClientRect().left).toBeGreaterThanOrEqual(plot.left - 1);
  });

  test('bars that a hidden series was beside take its room', async () => {
    await renderIn(one, <Chart />);
    const before = boxes()[2]!.width;
    await userEvent.click(slots('chart-legend-item')[0]!);
    expect(boxes()).toHaveLength(3);
    expect(boxes()[0]!.width).toBeGreaterThan(before * 1.8);
  });
});
