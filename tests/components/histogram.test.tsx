import { Histogram } from '@helico-tech/ui/chart';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const edges = [0, 10, 20, 40, 80];

describe.each(designs)('Histogram in $id', (design) => {
  test('a bar is as wide as its bucket, and people choose whole buckets', async () => {
    const choose = vi.fn();
    await renderIn(
      design,
      <div style={{ width: 480 }}>
        <Histogram
          label="Late"
          title="Minutes"
          edges={edges}
          range={[10, 40]}
          onRangeChange={choose}
          series={[{ id: 'a', label: 'Crossings', counts: [8, 4, 2, 1] }]}
        />
      </div>,
    );
    const bars = slots('histogram-bar');
    const [first, , third, last] = bars.map((bar) => bar.getBoundingClientRect().width);
    expect(third! / first!).toBeCloseTo(2, 1);
    expect(last! / first!).toBeCloseTo(4, 0);
    expect(bars.map(({ dataset }) => dataset['selected'])).toEqual([undefined, '', '', undefined]);
    slot('chart-plot').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(slot('chart-tooltip-title').textContent).toBe('0 – 10');
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}{Enter}');
    expect(choose).toHaveBeenLastCalledWith([0, 20]);
    await userEvent.keyboard('{End}{Shift>}{ArrowLeft}{/Shift}{Enter}');
    expect(choose).toHaveBeenLastCalledWith([20, 80]);
  });
  test('one among many is still there to see', async () => {
    await renderIn(
      design,
      <Histogram
        label="Late"
        title="Minutes"
        edges={edges}
        series={[{ id: 'a', label: 'A', counts: [90_000, 1, 0, 5] }]}
      />,
    );
    const heights = slots('histogram-bar').map((bar) => bar.getBoundingClientRect().height);
    expect(heights).toHaveLength(3);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0.99);
  });
});
