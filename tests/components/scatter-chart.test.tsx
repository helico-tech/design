import { ScatterChart, type ScatterPoint } from '@helico-tech/ui/chart';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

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
    expect(slot('chart-tooltip').textContent).toBe('HalvardPassengers90Minutes10');
    await userEvent.hover(plot, { position: { x: width / 2, y: height / 2 } });
    expect(slots('chart-tooltip')).toHaveLength(0);
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip-title').textContent).toBe('Ines');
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
