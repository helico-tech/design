import { ScatterChart, type ScatterChartProps, type ScatterPoint } from '@helico-tech/ui/chart';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const points: ScatterPoint[] = [
  { id: 'late', label: 'Halvard', x: 90, y: 10, series: 'b' },
  { id: 'first', label: 'Ines', x: 10, y: 90, series: 'a' },
  { id: 'broken', label: 'Nobody', x: Number.NaN, y: 1, series: 'a' },
];
const rest = {
  label: 'Loading',
  title: 'Ship',
  series: [
    { id: 'a', label: 'Day' },
    { id: 'b', label: 'Night' },
  ],
  x: { label: 'Passengers', min: 0, max: 100 },
  y: { label: 'Minutes', min: 0, max: 100 },
} as const;

describe.each(designs)('ScatterChart in $id', (design) => {
  test('keeps the selected mark when the series becomes a cloud', async () => {
    const many = Array.from({ length: 401 }, (_, id) => ({
      id: String(id),
      label: String(id),
      x: id % 100,
      y: id / 5,
      series: 'a',
    }));
    const screen = await renderAgainIn(design, <ScatterChart {...rest} points={many.slice(0, 400)} selected="1" />);
    expect(slots('scatter-point').filter((mark) => mark.hasAttribute('data-selected'))).toHaveLength(1);
    await screen.rerender(<ScatterChart {...rest} points={many} selected="1" />);
    expect(slots('scatter-cloud')).toHaveLength(1);
    expect(slot('scatter-point')).toHaveAttribute('data-selected', '');
  });

  test('finds the nearest point, and the keys go from left to right', async () => {
    const choose = vi.fn();
    await renderIn(
      design,
      <div style={{ width: 400 }}>
        <ScatterChart {...rest} points={points} selected="late" onSelect={choose} />
      </div>,
    );
    expect(slots('scatter-point').map(({ dataset }) => dataset['selected'])).toEqual([undefined, '']);
    const plot = slot('chart-plot');
    const { width, height } = plot.getBoundingClientRect();
    await userEvent.click(plot, { position: { x: width * 0.9 - 8, y: height * 0.9 - 8 } });
    expect(choose).toHaveBeenCalledExactlyOnceWith(points[0]);
    expect(slot('chart-tooltip').textContent).toBe('Halvard (Night, selected)Passengers90Minutes10');
    await userEvent.hover(plot, { position: { x: width / 2, y: height / 2 } });
    expect(slots('chart-tooltip')).toHaveLength(0);
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip-title').textContent).toBe('Ines (Day)');
  });
});

test('thousands of points are one element for each series', async () => {
  const many = Array.from({ length: 2000 }, (_, id) => ({
    id: String(id),
    label: '',
    x: id % 100,
    y: id / 20,
    series: 'a',
  }));
  await renderIn(packagedDesigns[0]!, <ScatterChart {...rest} points={many} />);
  expect(slots('scatter-point')).toHaveLength(0);
  expect(slots('scatter-cloud')).toHaveLength(1);
});

describe('ScatterChart', () => {
  const one = packagedDesigns[0]!;
  const four: ScatterPoint[] = [
    { id: '1', label: 'One', x: 10, y: 10, series: 'a' },
    { id: '2', label: 'Two', x: 30, y: 60, series: 'b' },
    { id: '3', label: 'Three', x: 60, y: 30, series: 'a' },
    { id: '4', label: 'Four', x: 90, y: 90, series: 'b' },
  ];
  const chart = (props: Partial<ScatterChartProps> = {}): React.ReactElement => (
    <div style={{ width: 400 }}>
      <ScatterChart {...rest} points={four} {...props} />
    </div>
  );
  const title = (): string => slot('chart-tooltip-title').textContent;

  test('a series that is hidden is gone for the keys, the pointer and the table too', async () => {
    const screen = await renderIn(one, chart());
    await userEvent.click(slots('chart-legend-item')[1]!);
    expect(slots('scatter-point')).toHaveLength(2);
    const plot = slot('chart-plot');
    plot.focus();
    const seen: string[] = [];
    await userEvent.keyboard('{ArrowRight}');
    seen.push(title());
    await userEvent.keyboard('{ArrowRight}');
    seen.push(title());
    await userEvent.keyboard('{ArrowRight}');
    seen.push(title());
    await userEvent.keyboard('{ArrowLeft}');
    seen.push(title());
    expect(seen).toEqual(['One (Day)', 'Three (Day)', 'Three (Day)', 'One (Day)']);
    const { width, height } = plot.getBoundingClientRect();
    await userEvent.hover(plot, { position: { x: width * 0.3, y: height * 0.4 } });
    expect(slots('chart-tooltip')).toHaveLength(0);
    await screen.getByRole('button', { name: 'View as table' }).click();
    expect(slots('table-row').map((row) => row.textContent)).toHaveLength(2);
    expect(document.querySelector('[data-slot="chart-table"]')!.textContent).not.toContain('Two');
  });

  test('a point outside the ends that the app gives is not there', async () => {
    await renderIn(one, chart({ x: { label: 'Passengers', min: 20, max: 80 }, y: { label: 'Minutes', max: 50 } }));
    expect(slots('scatter-point')).toHaveLength(1);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(title()).toBe('Three (Day)');
  });

  test('writes each axis in its own way, and keeps a limit in view', async () => {
    await renderIn(
      one,
      chart({
        x: { label: 'Load', format: { style: 'unit', unit: 'liter' } },
        y: { label: 'Late', format: { minimumFractionDigits: 1 } },
        thresholds: [{ value: 300, label: 'Limit 300' }],
      }),
    );
    expect(slot('chart-threshold').textContent).toBe('Limit 300');
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip').textContent).toBe('One (Day)Load10 lLate10.0');
  });

  test('says at each axis what it measures, on a phone too', async () => {
    await renderIn(one, chart({ x: { label: 'Beförderte Fahrgäste' }, y: { label: 'Verladungsdauer in Minuten' } }));
    slot('chart').parentElement!.style.width = '320px';
    await settle();
    const plot = slot('chart-plot').getBoundingClientRect();
    const [side, below] = slots('chart-axis-title').map((words) => words.getBoundingClientRect());
    expect(slots('chart-axis-title').map((words) => words.textContent)).toEqual([
      'Verladungsdauer in Minuten',
      'Beförderte Fahrgäste',
    ]);
    expect(side!.bottom).toBeLessThanOrEqual(plot.top);
    expect(below!.top).toBeGreaterThanOrEqual(plot.bottom);
    expect(below!.bottom).toBeLessThanOrEqual(slot('chart-body').getBoundingClientRect().bottom + 1);
  });

  test('with fewer points than before the crosshair stays at the nearest', async () => {
    const screen = await renderAgainIn(one, chart());
    slot('chart-plot').focus();
    await userEvent.keyboard('{End}');
    expect(title()).toBe('Four (Night)');
    await screen.rerender(chart({ points: four.slice(0, 1) }));
    expect(title()).toBe('One (Day)');
    // Its series too, or the wrong ones step back.
    expect(slots('chart-series').map(({ dataset }) => dataset['dimmed'])).toEqual([undefined, '']);
  });

  test('without a series on the points they are of the first one, and nobody repeats its name', async () => {
    await renderIn(
      one,
      chart({ series: [{ id: 'a', label: 'All' }], points: four.map(({ id, label, x, y }) => ({ id, label, x, y })) }),
    );
    expect(slots('scatter-point')).toHaveLength(4);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(title()).toBe('One');
  });

  test('from right to left small numbers are at the right, and the left arrow goes on', async () => {
    await renderIn(one, chart(), { direction: 'rtl' });
    const { left, top, width, height } = slot('chart-plot').getBoundingClientRect();
    // The shapes, because those are what people see.
    const places = slots('scatter-point-shape').map((shape) => shape.getBoundingClientRect());
    expect(Math.abs(places[0]!.left + places[0]!.width / 2 - left - width * 0.9)).toBeLessThan(1.5);
    expect(Math.abs(places[0]!.top + places[0]!.height / 2 - top - height * 0.9)).toBeLessThan(1.5);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}{ArrowLeft}');
    expect(title()).toBe('Two (Night)');
  });
});
