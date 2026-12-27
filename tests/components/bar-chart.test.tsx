import { BarChart, type BarChartProps } from '@helico-tech/ui/chart';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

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
