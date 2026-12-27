import { ChartSync, createTimeBuffer, TimeSeriesChart, type TimeSeriesChartProps } from '@helico-tech/ui/chart';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, settle, slot, slots } from '../support/render';

const hour = 3_600_000;
const start = Date.UTC(2026, 11, 27);
const times = Array.from({ length: 12 }, (_, index) => start + index * hour);
const numbers = [5, 8, 6, null, null, 9, null, 12, 10, 14, 13, 4];

function Chart(props: Partial<TimeSeriesChartProps>): React.ReactElement {
  return (
    <div style={{ width: 500 }}>
      <TimeSeriesChart
        label="Bookings"
        times={times}
        interval={hour}
        series={[{ id: 'a', label: 'Norvik', values: numbers }]}
        {...props}
      />
    </div>
  );
}
const box = (element: HTMLElement): DOMRect => element.getBoundingClientRect();
const inPlot = (element: HTMLElement): { left: number; top: number } => {
  const plot = box(slot('chart-plot'));
  const own = box(element);
  return { left: (own.left - plot.left) / plot.width, top: (own.top - plot.top) / plot.height };
};

describe.each(designs)('TimeSeriesChart in $id', (design) => {
  test('leaves a gap where a value is missing, and shows one that stands alone', async () => {
    await renderIn(design, <Chart />, { timeZone: 'UTC' });
    expect(slots('time-series-line')).toHaveLength(2);
    expect(slots('time-series-point')).toHaveLength(1);
    expect(inPlot(slot('time-series-point')).left).toBeCloseTo(5 / 11, 1);
  });

  test('what is not complete is dashed, and said', async () => {
    await renderIn(design, <Chart incompleteAfter={times[11]} />, { timeZone: 'UTC' });
    const dashed = slots('time-series-line').filter((line) => line.dataset['incomplete'] !== undefined);
    expect(dashed).toHaveLength(1);
    slot('chart-plot').focus();
    await userEvent.keyboard('{End}');
    expect(slot('chart-tooltip-title').textContent).toMatch(/11:00.*\(not complete yet\)/);
  });

  test('bars lie on each other, and only the last one has a free end', async () => {
    const own = [2, -3, 4];
    await renderIn(
      design,
      <Chart
        times={times.slice(0, 3)}
        series={[
          { id: 'a', label: 'A', type: 'bar', values: own },
          { id: 'b', label: 'B', type: 'bar', values: [1, 1, 0] },
        ]}
      />,
    );
    const bars = slots('time-series-bar');
    expect(bars.map((bar) => bar.dataset['end'])).toEqual([undefined, '', '', '', '']);
    expect(bars.map((bar) => bar.dataset['negative'])).toEqual([undefined, '', undefined, undefined, undefined]);
    // The first of B stands on the first of A.
    expect(box(bars[3]!).bottom).toBeCloseTo(box(bars[0]!).top, 0);
    // The label of zero is where they part.
    expect(box(bars[1]!).top).toBeCloseTo(box(bars[2]!).bottom, 0);
  });

  test('two charts have one crosshair, and only the one with the pointer has a tooltip', async () => {
    await renderIn(
      design,
      <ChartSync>
        <Chart label="One" />
        <Chart label="Two" />
      </ChartSync>,
    );
    await userEvent.hover(slots('chart-plot')[0]!, { position: { x: 200, y: 40 } });
    const [first, second] = slots('chart-crosshair').map((line) => [line.hidden, Math.round(box(line).left)]);
    expect(first).toEqual(second);
    expect(first![0]).toBe(false);
    expect(slots('chart-tooltip')).toHaveLength(1);
    await userEvent.unhover(slots('chart-plot')[0]!);
    await vi.waitFor(() => expect(slots('chart-crosshair').every(({ hidden }) => hidden)).toBe(true));
  });

  test('a stream comes in, and the crosshair stays at its time', async () => {
    const buffer = createTimeBuffer({ series: ['a'], capacity: 5 });
    for (let index = 0; index < 5; index += 1) buffer.append(start + index * hour, { a: index });
    await renderIn(design, <Chart buffer={buffer} window={4 * hour} series={[{ id: 'a', label: 'A' }]} />, {
      timeZone: 'UTC',
    });
    slot('chart-plot').focus();
    await userEvent.keyboard('{End}{ArrowLeft}');
    expect(slot('chart-tooltip-title').textContent).toContain('03:00');
    buffer.append(start + 5 * hour, { a: 50 });
    await vi.waitFor(() =>
      expect(slots('chart-axis-label').some((label) => Number(label.textContent) >= 50)).toBe(true),
    );
    expect(slot('chart-tooltip-title').textContent).toContain('03:00');
    expect(slot('chart-tooltip-value').textContent).toBe('3');
  });
});

test('hides neither a peak nor the ends of 20,000 values, with few points', async () => {
  const [design] = packagedDesigns;
  const many = Array.from({ length: 20_000 }, (_, index) => (index === 12_345 ? 900 : Math.sin(index / 300) * 10));
  await renderIn(
    design!,
    <Chart
      times={many.map((_, index) => start + index * 1000)}
      interval={1000}
      series={[{ id: 'a', label: 'A', values: many }]}
    />,
  );
  const path = slot('time-series-line').getAttribute('d')!;
  const plot = box(slot('chart-plot'));
  expect(path.split('L').length).toBeLessThan(plot.width * 4 + 8);
  const tops = path.split('L').map((point) => Number(point.replace('M', '').split(' ')[1]));
  expect(Math.min(...tops)).toBeLessThan(plot.height * 0.15);
});

test('values that come while nobody sees the chart are not drawn', async () => {
  const [design] = packagedDesigns;
  const buffer = createTimeBuffer({ series: ['a'], capacity: 100 });
  buffer.append(start, { a: 1 });
  buffer.append(start + 1000, { a: 2 });
  const look = vi.spyOn(buffer, 'snapshot');
  await renderIn(
    design!,
    <>
      <div style={{ height: 5000 }} />
      <Chart buffer={buffer} window={10_000} series={[{ id: 'a', label: 'A' }]} />
    </>,
  );
  await settle();
  look.mockClear();
  buffer.append(start + 2000, { a: 3 });
  await settle();
  expect(look).not.toHaveBeenCalled();
  slot('chart').scrollIntoView();
  await vi.waitFor(() => expect(look).toHaveBeenCalled());
});
