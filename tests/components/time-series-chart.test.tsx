import { ChartSync, createTimeBuffer, TimeSeriesChart, type TimeSeriesChartProps } from '@helico-tech/ui/chart';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderAgainIn, renderIn, settleSize, slot, slots } from '../support/render';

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
  test('in a low chart the lines have their names above the plot, and none of them lies on the data', async () => {
    const named = {
      markers: [
        { time: times[6]!, label: 'Release 4.12' },
        { time: start - hour, label: 'Before the chart' },
      ],
      thresholds: [
        { value: 9, label: 'Limit 9', tone: 'danger' as const },
        { value: 900, label: 'Off the axis' },
      ],
      min: 0,
      max: 20,
    };
    const screen = await renderAgainIn(design, <Chart {...named} height={110} />);
    await expect
      .poll(() => slots('chart-line-name').map((name) => name.textContent))
      .toEqual(['Limit 9', 'Release 4.12']);
    expect(slot('chart-plot').textContent).not.toMatch(/Limit|Release/);
    expect(slots('chart-threshold')).toHaveLength(1);
    expect(slots('time-series-marker')).toHaveLength(1);
    // Half of a number of the axis stands above the plot.
    const names = box(slot('chart-lines'));
    for (const label of slots('chart-axis-label')) expect(box(label).top).toBeGreaterThanOrEqual(names.bottom - 1);

    await screen.rerender(<Chart {...named} height={260} />);
    await expect.poll(() => slots('chart-line-name')).toHaveLength(0);
    expect(slot('chart-threshold-label').textContent).toBe('Limit 9');
    expect(slot('time-series-marker-label').textContent).toBe('Release 4.12');
  });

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
  // The browser says only when it draws that the chart is out of sight.
  await settleSize();
  look.mockClear();
  buffer.append(start + 2000, { a: 3 });
  await settleSize();
  expect(look).not.toHaveBeenCalled();
  slot('chart').scrollIntoView();
  await vi.waitFor(() => expect(look).toHaveBeenCalled());
});

describe('TimeSeriesChart', () => {
  const one = packagedDesigns[0]!;
  const utc = { timeZone: 'UTC', locale: 'en-GB' } as const;
  const few = times.slice(0, 5);
  const title = (): string => slot('chart-tooltip-title').textContent;
  /** The points of a path, in pixels. */
  const pointsOf = (path: HTMLElement): [number, number][] =>
    path
      .getAttribute('d')!
      .slice(1)
      .split('L')
      .map((point) => point.split(' ').map(Number) as [number, number]);
  /** Where a dot of the crosshair stands. */
  const dotAt = (index: number): number => {
    const dot = box(slots('chart-dot-shape')[index]!);
    return dot.top + dot.height / 2;
  };

  test('one value alone stands in the middle, as a line, an area and a bar', async () => {
    const screen = await renderAgainIn(one, <div />, utc);
    for (const type of ['line', 'area', 'bar'] as const) {
      // oxlint-disable-next-line no-await-in-loop -- One after the other in the same page.
      await screen.rerender(
        <Chart times={[start]} interval={undefined} series={[{ id: 'a', label: 'A', type, values: [5] }]} />,
      );
      const mark = box(slot(type === 'bar' ? 'time-series-bar' : 'time-series-end'));
      const plot = box(slot('chart-plot'));
      expect((mark.left + mark.width / 2 - plot.left) / plot.width, type).toBeCloseTo(0.5, 1);
    }
  });

  test.each(['linear', 'monotone', 'step'] as const)(
    'has no hole where the values are not complete, with a %s line',
    async (curve) => {
      await renderIn(
        one,
        <Chart
          curve={curve}
          times={few}
          incompleteAfter={few[3]}
          series={[{ id: 'a', label: 'A', values: [1, 5, 2, 8, 3] }]}
        />,
        utc,
      );
      const [sure, rest] = slots('time-series-line').map(pointsOf);
      expect(rest![0]).toEqual(sure!.at(-1));
      // From the last sure value on.
      expect(rest![0]![0] / box(slot('chart-plot')).width).toBeCloseTo(0.5, 1);
    },
  );

  test('a curve has more points than a straight line, and a step only goes across and up', async () => {
    const values = [{ id: 'a', label: 'A', values: [1, 5, 2, 8, 3] }];
    const screen = await renderAgainIn(one, <Chart times={few} series={values} />, utc);
    expect(pointsOf(slot('time-series-line'))).toHaveLength(5);
    await screen.rerender(<Chart times={few} series={values} curve="monotone" />);
    expect(pointsOf(slot('time-series-line')).length).toBeGreaterThan(20);
    await screen.rerender(<Chart times={few} series={values} curve="step" />);
    const steps = pointsOf(slot('time-series-line'));
    for (const [index, [x, y]] of steps.slice(1).entries()) {
      expect(x === steps[index]![0] || y === steps[index]![1]).toBe(true);
    }
  });

  test('the dot of the crosshair is on its area, without the hidden ones and never at a gap', async () => {
    const areas = [
      { id: 'a', label: 'A', type: 'area' as const, values: [10, 10, 10, 10, 10] },
      { id: 'b', label: 'B', type: 'area' as const, values: [20, Number.NaN, 20, -5, 20] },
    ];
    await renderIn(one, <Chart stacked times={few} max={40} series={areas} />, utc);
    // In its first frame a chart still learns how large it is.
    await settleSize();
    const at = (value: number): number => {
      const zero = document.querySelector('[data-slot="chart-grid-line"][data-axis="y"][data-zero]')!;
      const lines = [...document.querySelectorAll('[data-slot="chart-grid-line"][data-axis="y"]')].map(
        (line) => box(line as HTMLElement).top,
      );
      const labels = [...document.querySelectorAll('[data-slot="chart-axis"][data-axis="y"] > *')].map((label) =>
        Number(label.textContent),
      );
      const step = (box(zero as HTMLElement).top - Math.min(...lines)) / Math.max(...labels);
      return box(zero as HTMLElement).top - value * step;
    };
    const plot = slot('chart-plot');
    plot.focus();
    await userEvent.keyboard('{Home}');
    expect(dotAt(0)).toBeCloseTo(at(10), -1);
    expect(Math.abs(dotAt(1) - at(30))).toBeLessThan(2);
    await userEvent.keyboard('{ArrowRight}');
    expect(slots('chart-dot').map(({ hidden }) => hidden)).toEqual([false, true]);
    // What is below zero goes down from zero, and not from the top of the other.
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(Math.abs(dotAt(1) - at(-5))).toBeLessThan(2);
    await userEvent.click(slots('chart-legend-item')[0]!);
    plot.focus();
    await userEvent.keyboard('{Home}');
    expect(Math.abs(dotAt(0) - at(20))).toBeLessThan(2);
  });

  test('no ground covers a line, in whatever order the app gives them', async () => {
    const values = [3, 4, 5, 4, 3];
    const series = (['line', 'area', 'area', 'bar'] as const).map((type, index) => ({
      id: String(index),
      label: type,
      type,
      values,
    }));
    const drawn = (): (string | undefined)[] => slots('chart-series').map(({ dataset }) => dataset['color']);
    const screen = await renderAgainIn(one, <Chart times={few} series={series} />, utc);
    expect(drawn()).toEqual(['orange', 'teal', 'yellow', 'blue']);
    // On each other the lowest one is drawn last, and its line lies on the ground of the next.
    await screen.rerender(<Chart stacked times={few} series={series} />);
    expect(drawn()).toEqual(['yellow', 'teal', 'orange', 'blue']);
  });

  test('zero is in the axis of an area and a bar, whatever the app says, and not of a line', async () => {
    const series = (type: 'area' | 'bar' | 'line'): TimeSeriesChartProps['series'] => [
      { id: 'a', label: 'A', type, values: [50, 55, 60, 58, 52] },
    ];
    const screen = await renderAgainIn(one, <Chart times={few} series={series('line')} min={40} />, utc);
    const least = (): number =>
      Math.min(
        ...[...document.querySelectorAll('[data-slot="chart-axis"][data-axis="y"] > *')].map((label) =>
          Number(label.textContent),
        ),
      );
    expect(least()).toBe(40);
    await screen.rerender(<Chart times={few} series={series('area')} min={40} />);
    expect(least()).toBe(0);
    await screen.rerender(<Chart times={few} series={series('bar')} min={40} />);
    expect(least()).toBe(0);
  });

  test.each(['line', 'area', 'bar'] as const)(
    'nothing of a %s stands outside the plot when the app shows a part',
    async (type) => {
      await renderIn(
        one,
        <Chart
          from={times[2]! + hour / 3}
          to={times[9]}
          max={8}
          series={[{ id: 'a', label: 'A', type, values: numbers }]}
        />,
        utc,
      );
      const plot = box(slot('chart-plot'));
      for (const mark of ['time-series-bar', 'time-series-point', 'time-series-end'].flatMap(slots)) {
        const { left, right, top, bottom } = box(mark);
        expect(left).toBeGreaterThanOrEqual(plot.left - 1);
        expect(right).toBeLessThanOrEqual(plot.right + 1);
        expect(top).toBeGreaterThanOrEqual(plot.top - 1);
        expect(bottom).toBeLessThanOrEqual(plot.bottom + 1);
      }
      for (const line of slots('time-series-line')) {
        expect(getComputedStyle(line.closest('svg')!).clipPath).toMatch(/^inset/);
      }
    },
  );

  test('the axis is about the values that show, and not about an old peak', async () => {
    const values = [1000, 900, 10, 12, 16, 11, 13, 12, 14, 900, 10, 10];
    const chart = (type: 'bar' | 'line', props: Partial<TimeSeriesChartProps> = {}): React.ReactElement => (
      <Chart from={times[2]} to={times[8]} series={[{ id: 'a', label: 'A', type, values }]} {...props} />
    );
    const most = (): number =>
      Math.max(
        ...[...document.querySelectorAll('[data-axis="y"] > [data-slot="chart-axis-label"]')].map((tick) =>
          Number(tick.textContent.replaceAll(/[^\d.-]/g, '')),
        ),
      );
    const screen = await renderAgainIn(one, chart('line'), utc);
    await expect.poll(most).toBeLessThanOrEqual(20);
    // Half of the bar at the edge shows.
    await screen.rerender(chart('bar', { to: times[8]! + hour }));
    await expect.poll(most).toBeGreaterThanOrEqual(900);
    // Between two values only the line between them shows.
    await screen.rerender(chart('line', { from: times[3]! + 60_000, to: times[4]! - 60_000 }));
    await expect.poll(most).toBeGreaterThanOrEqual(16);
    await expect.poll(most).toBeLessThanOrEqual(20);
  });

  test('a part of bars ends where the last one ends, and covers it', async () => {
    const choose = vi.fn();
    const series = [{ id: 'a', label: 'A', type: 'bar' as const, values: [1, 2, 3, 4] }];
    const own = { times: times.slice(0, 4), series, onRangeChange: choose };
    const screen = await renderAgainIn(one, <Chart {...own} />, utc);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}{Shift>}{ArrowRight}{ArrowRight}{/Shift}{Enter}');
    expect(choose).toHaveBeenCalledExactlyOnceWith([times[0], times[3]]);
    await screen.rerender(<Chart {...own} range={[times[0]!, times[3]!]} />);
    await vi.waitFor(() => {
      const [range, bars] = [box(slot('chart-range')), slots('time-series-bar').map(box)];
      expect(range.left).toBeLessThanOrEqual(bars[0]!.left);
      expect(range.right).toBeGreaterThanOrEqual(bars[2]!.right);
      expect(range.right).toBeLessThanOrEqual(bars[3]!.left);
    });
    await userEvent.keyboard('{Escape}{Escape}');
    await screen.rerender(<Chart {...own} range={null} />);
    expect(slot('chart-range').hidden).toBe(true);
  });

  test('without one value there is no data', async () => {
    const empty = { id: 'a', label: 'A', values: times.map(() => null) };
    const screen = await renderAgainIn(one, <Chart series={[empty]} />, utc);
    expect(slot('chart').dataset['status']).toBe('empty');
    await expect.element(screen.getByText('No data')).toBeVisible();
    await screen.rerender(<Chart series={[empty, { id: 'b', label: 'B', values: numbers }]} />);
    expect(slot('chart').dataset['status']).toBe('ready');
  });

  test('the keys, the pointer and the table stay in the part that shows', async () => {
    const all = numbers.map((value) => value ?? 1);
    const screen = await renderIn(
      one,
      <Chart from={times[2]! + 60_000} to={times[9]! - 60_000} series={[{ id: 'a', label: 'A', values: all }]} />,
      utc,
    );
    const plot = slot('chart-plot');
    plot.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(title()).toContain('03:00');
    await userEvent.keyboard('{ArrowLeft}');
    expect(title()).toContain('03:00');
    await userEvent.keyboard('{End}');
    expect(title()).toContain('08:00');
    await userEvent.hover(plot, { position: { x: box(plot).width - 1, y: 30 } });
    expect(title()).toContain('08:00');
    await screen.getByRole('button', { name: 'View as table' }).click();
    expect(slots('table-row')).toHaveLength(6);
  });

  test('an event is on its place, and in the words of the time beside it', async () => {
    const markers = [
      { time: times[8]! + 60_000, label: 'Störungsmeldung im Buchungssystem', tone: 'danger' as const },
      { time: times[8]!, label: 'Release 2.4' },
      { time: times[0]! - hour, label: 'Long ago' },
    ];
    await renderIn(one, <Chart markers={markers} />, utc);
    slot('chart').parentElement!.style.width = '320px';
    await settleSize();
    const plot = box(slot('chart-plot'));
    expect(slots('time-series-marker').map(({ dataset }) => dataset['tone'])).toEqual(['danger', 'neutral']);
    for (const label of slots('time-series-marker-label')) {
      expect(box(label).left).toBeGreaterThanOrEqual(plot.left - 1);
      expect(box(label).right).toBeLessThanOrEqual(plot.right + 1);
      // A long one goes on below, and its lines end at the line of the event.
      expect(getComputedStyle(label).textAlign).toBe('right');
    }
    slot('chart-plot').focus();
    await userEvent.keyboard('{End}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(title()).toMatch(/08:00 \(Störungsmeldung im Buchungssystem, Release 2\.4\)$/);
    await userEvent.keyboard('{Home}');
    expect(title()).not.toContain('Long ago');
  });

  test('the words of events that are close stand below each other, and those far away on one line', async () => {
    const markers = [
      { time: times[1]!, label: 'Release 2.4' },
      { time: times[9]!, label: 'Storm' },
      { time: times[10]!, label: 'North closed' },
    ];
    await renderIn(one, <Chart markers={markers} />, utc);
    const [release, storm, north] = slots('time-series-marker-label').map(box);
    expect(storm!.top).toBeCloseTo(release!.top, 0);
    expect(north!.top).toBeGreaterThanOrEqual(storm!.bottom - 1);
  });

  test('writes in the way of the app, and gives it what people choose', async () => {
    const [choose, select] = [vi.fn(), vi.fn()];
    await renderIn(
      one,
      <Chart
        times={few}
        format={{ style: 'percent' }}
        series={[{ id: 'a', label: 'A', values: [0.1, 0.2, 0.3, 0.4, 0.5] }]}
        thresholds={[{ value: 0.8, label: 'Limit 80%', tone: 'danger' }]}
        range={[few[1]!, few[2]!]}
        onRangeChange={choose}
        onSelect={select}
      />,
      utc,
    );
    expect(slot('chart-threshold').dataset['tone']).toBe('danger');
    expect(slot('chart-range').hidden).toBe(false);
    expect(inPlot(slot('chart-range')).left).toBeCloseTo(0.25, 1);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip-value').textContent).toBe('10%');
    await userEvent.keyboard('{Enter}');
    expect(select).toHaveBeenCalledExactlyOnceWith({ index: 0, series: null });
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}{Enter}');
    expect(choose).toHaveBeenCalledExactlyOnceWith([few[0], few[1]]);
  });

  test('without an interval only a missing value is a gap, and with one a missing time too', async () => {
    const own = [few[0]!, few[1]!, few[4]!, few[4]! + hour];
    const values = [{ id: 'a', label: 'A', values: [1, 2, 3, 4] }];
    const screen = await renderAgainIn(one, <Chart times={own} interval={undefined} series={values} />, utc);
    expect(slots('time-series-line')).toHaveLength(1);
    await screen.rerender(<Chart times={own} interval={hour} series={values} />);
    expect(slots('time-series-line')).toHaveLength(2);
  });

  test('another buffer shows its own values at once', async () => {
    const make = (value: number): ReturnType<typeof createTimeBuffer> => {
      const buffer = createTimeBuffer({ series: ['a'], capacity: 9 });
      for (let index = 0; index < 5; index += 1) buffer.append(start + index * hour, { a: value });
      return buffer;
    };
    const [first, second] = [make(1), make(2)];
    const chart = (buffer: ReturnType<typeof createTimeBuffer>): React.ReactElement => (
      <Chart buffer={buffer} view="table" series={[{ id: 'a', label: 'A' }]} />
    );
    const cell = (): string => slots('table-row')[0]!.textContent.at(-1)!;
    const screen = await renderAgainIn(one, chart(first), utc);
    expect(cell()).toBe('1');
    await screen.rerender(chart(second));
    expect(cell()).toBe('2');
  });

  test('a stream takes the crosshair away with the time that goes out of view', async () => {
    const buffer = createTimeBuffer({ series: ['a'], capacity: 50 });
    for (let index = 0; index < 5; index += 1) buffer.append(start + index * hour, { a: index });
    await renderIn(one, <Chart buffer={buffer} window={4 * hour} series={[{ id: 'a', label: 'A' }]} />, utc);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(title()).toContain('00:00');
    buffer.append(start + 6 * hour, { a: 1 });
    await vi.waitFor(() => expect(slots('chart-tooltip')).toHaveLength(0));
    // And the keys begin with what shows now.
    await userEvent.keyboard('{ArrowRight}');
    expect(title()).toContain('02:00');
  });

  test('the part that people chose goes out of view with its time', async () => {
    const at = (from: number, to: number): React.ReactElement => (
      <Chart
        times={few}
        from={from}
        to={to}
        range={[start, start + hour]}
        series={[{ id: 'a', label: 'A', values: [1, 2, 3, 4, 5] }]}
      />
    );
    const screen = await renderAgainIn(one, at(start, start + 4 * hour), utc);
    const widthOf = (): number => box(slot('chart-range')).width / box(slot('chart-plot')).width;
    // The words beside the plot are measured first, and then it is narrower.
    await expect.poll(widthOf).toBeCloseTo(0.25, 2);
    await screen.rerender(at(start + hour / 2, start + 4.5 * hour));
    await expect.poll(widthOf).toBeCloseTo(0.125, 2);
    await screen.rerender(at(start + 2 * hour, start + 6 * hour));
    expect(slot('chart-range').hidden).toBe(true);
    await screen.rerender(at(start - 6 * hour, start - 2 * hour));
    expect(slot('chart-range').hidden).toBe(true);
  });

  test('from right to left time goes to the left, with its bars and its dashes', async () => {
    await renderIn(
      one,
      <Chart
        times={few}
        incompleteAfter={few[4]}
        series={[
          { id: 'a', label: 'A', values: [1, 2, 3, 4, 5] },
          { id: 'b', label: 'B', type: 'bar', values: [1, 2, 3, 4, 5] },
        ]}
      />,
      { ...utc, direction: 'rtl' },
    );
    const bars = slots('time-series-bar');
    expect(box(bars[0]!).left).toBeGreaterThan(box(bars[4]!).left);
    expect(bars.map(({ dataset }) => dataset['incomplete'])).toEqual([undefined, undefined, undefined, undefined, '']);
    const [sure, rest] = slots('time-series-line').map(pointsOf);
    expect(rest![0]).toEqual(sure!.at(-1));
    expect(rest!.at(-1)![0]).toBeLessThan(sure![0]![0]);
    // The shape is at the end of the line, and that is where its bar is too.
    const [end, last] = [box(slot('time-series-end-shape')), box(bars[4]!)];
    expect(Math.abs(end.left + end.width / 2 - last.left - last.width / 2)).toBeLessThan(1.5);
  });

  test('all hidden, all missing and all zero break nothing', async () => {
    const screen = await renderAgainIn(one, <Chart hiddenSeries={['a']} />, utc);
    expect(slots('time-series-line')).toHaveLength(0);
    for (const value of [null, 0, 1e-9, 5e12]) {
      // oxlint-disable-next-line no-await-in-loop -- One after the other in the same page.
      await screen.rerender(<Chart series={[{ id: 'a', label: 'A', values: times.map(() => value) }]} />);
      expect(slots('time-series-line')).toHaveLength(value === null ? 0 : 1);
      expect(slot('chart').innerHTML).not.toContain('NaN');
    }
  });
});
