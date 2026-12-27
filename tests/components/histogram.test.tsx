import { Histogram, type HistogramProps } from '@helico-tech/ui/chart';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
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

describe('Histogram', () => {
  const one = packagedDesigns[0]!;
  const chart = (props: Partial<HistogramProps> = {}): React.ReactElement => (
    <div style={{ width: 480 }}>
      <Histogram
        label="Late"
        title="Minutes"
        edges={edges}
        series={[
          { id: 'a', label: 'Day', counts: [8, 4, 2, 1] },
          { id: 'b', label: 'Night', counts: [2, 0, 2, 0] },
        ]}
        {...props}
      />
    </div>
  );
  const box = (element: Element): DOMRect => element.getBoundingClientRect();

  test('one bucket can be chosen with a press, with Enter and with a small drag', async () => {
    const choose = vi.fn();
    await renderIn(one, chart({ onRangeChange: choose }));
    const plot = slot('chart-plot');
    const { width } = box(plot);
    await userEvent.click(plot, { position: { x: width * 0.2, y: 20 } });
    expect(choose).toHaveBeenLastCalledWith([10, 20]);
    await userEvent.keyboard('{End}{Enter}');
    expect(choose).toHaveBeenLastCalledWith([40, 80]);
    await userEvent.dragAndDrop(plot, plot, {
      // The middle of the bucket before is nearer to this place.
      sourcePosition: { x: width * 0.55, y: 20 },
      targetPosition: { x: width * 0.95, y: 20 },
    });
    expect(choose).toHaveBeenLastCalledWith([40, 80]);
    expect(choose).toHaveBeenCalledTimes(3);
    await userEvent.keyboard('{Escape}');
    expect(choose).toHaveBeenCalledTimes(3);
  });

  test('without onRangeChange nothing can be chosen, and nobody is told so', async () => {
    await renderIn(one, chart());
    const plot = slot('chart-plot');
    plot.focus();
    await userEvent.keyboard('{Home}{Shift>}{ArrowRight}{/Shift}{Enter}');
    expect(slot('chart-range').hidden).toBe(true);
    expect(document.getElementById(plot.getAttribute('aria-describedby')!)!.textContent).not.toContain('Enter');
  });

  test('the light at the pointer is as wide as the bucket', async () => {
    await renderIn(one, chart());
    const plot = slot('chart-plot');
    await userEvent.hover(plot, { position: { x: box(plot).width * 0.7, y: 20 } });
    expect(slot('chart-crosshair').dataset['band']).toBe('');
    expect(box(slot('chart-crosshair')).width / box(plot).width).toBeCloseTo(0.5, 1);
  });

  test('a chosen bucket is said, and only the last bar of a pile has a free end', async () => {
    await renderIn(one, chart({ range: [0, 10] }));
    expect(slots('histogram-bar').map(({ dataset }) => dataset['end'])).toEqual([undefined, '', undefined, '', '', '']);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip-title').textContent).toBe('0 – 10 (selected)');
    await userEvent.keyboard('{ArrowRight}');
    expect(slot('chart-tooltip-title').textContent).toBe('10 – 20');
  });

  test('counts have no half ones on the axis, and the app says how to write', async () => {
    await renderIn(
      one,
      chart({
        edgeFormat: { style: 'unit', unit: 'liter' },
        format: { minimumIntegerDigits: 2 },
        series: [{ id: 'a', label: 'All', counts: [1, 0, 1, 0] }],
      }),
    );
    const labels = [...document.querySelectorAll('[data-slot="chart-axis"][data-axis="y"] > *')];
    expect(labels.map((label) => label.textContent)).toEqual(['01', '00']);
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip').textContent).toBe('0 l – 10 lAll01');
  });

  test('buckets of time have times, in the zone of the page', async () => {
    const start = Date.UTC(2026, 11, 27, 10);
    await renderIn(one, chart({ unit: 'time', edges: [0, 1, 2, 3, 4].map((hour) => start + hour * 3_600_000) }), {
      timeZone: 'Asia/Kolkata',
      locale: 'en-GB',
    });
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}');
    expect(slot('chart-tooltip-title').textContent).toMatch(/15:30 – .*16:30/);
  });

  test('from right to left the first bucket is at the right', async () => {
    const choose = vi.fn();
    await renderIn(one, chart({ onRangeChange: choose }), { direction: 'rtl' });
    const plot = slot('chart-plot');
    expect(box(slots('histogram-bar')[0]!).right).toBeCloseTo(box(plot).right, -1);
    await userEvent.click(plot, { position: { x: box(plot).width * 0.95, y: 20 } });
    expect(choose).toHaveBeenLastCalledWith([0, 10]);
    await userEvent.keyboard('{Home}{Shift>}{ArrowLeft}{/Shift}{Enter}');
    expect(choose).toHaveBeenLastCalledWith([0, 20]);
  });

  test('without any bucket there is no data', async () => {
    const screen = await renderIn(one, chart({ edges: [] }));
    await expect.element(screen.getByText('No data')).toBeVisible();
  });
});
