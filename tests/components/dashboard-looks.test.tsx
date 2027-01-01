import { BarList, RangeIndicator, Sparkline, StatusGrid } from '@helico-tech/ui';
import {
  BarChart,
  FunnelChart,
  Heatmap,
  Histogram,
  PieChart,
  ScatterChart,
  TimeSeriesChart,
} from '@helico-tech/ui/chart';
import type * as React from 'react';
import { describe, expect, test } from 'vitest';
import { commands, page } from 'vitest/browser';
import { packagedDesigns } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

/**
 * The parts of charts and dashboards that are only a ground or a line. A browser takes away every background in the colours of the
 * system, and then a bar is gone, while all rules of the design are still there to read. So this looks at pixels, and it
 * fails until each design has given these parts a look.
 */

async function pixelsOf(element: HTMLElement): Promise<Uint8ClampedArray> {
  const png = await page.screenshot({ element, save: false });
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, image.width, image.height).data;
}

/** How many pixels have clearly another colour. */
function changes(one: Uint8ClampedArray, other: Uint8ClampedArray): number {
  let count = 0;
  for (let index = 0; index < one.length; index += 4) {
    const parts = [0, 1, 2].map((part) => Math.abs(one[index + part]! - other[index + part]!));
    if (Math.max(...parts) > 60) count += 1;
  }
  return count;
}

const cells = (['ok', 'late', 'failed', 'off', 'active'] as const).map((status) => ({
  id: status,
  label: status,
  status,
}));
const parts: [name: string, slots: string[], element: React.ReactElement][] = [
  ['Sparkline as a line', ['sparkline-line', 'sparkline-end'], <Sparkline key="" label="Up" points={[1, 3, 2]} />],
  ['Sparkline as bars', ['sparkline-bar'], <Sparkline key="" label="Up" type="bar" points={[1, 3, 2]} />],
  [
    'BarList',
    ['bar-list-bar'],
    <BarList key="" label="Routes" items={[{ id: 'a', label: 'Norvik', value: 4 }]} max={6} />,
  ],
  ['StatusGrid', ['status-grid-cell'], <StatusGrid key="" label="Engines" groups={[{ id: 'all', cells }]} />],
  [
    'RangeIndicator',
    ['range-indicator-track', 'range-indicator-band', 'range-indicator-mark', 'range-indicator-target'],
    <RangeIndicator key="" label="Oil" value={9} min={0} max={12} low={3} high={6} target={4} />,
  ],
  [
    'Heatmap',
    ['heatmap-cell', 'heatmap-scale-step'],
    <Heatmap key="" label="Week" title="Hour" columns={['08', '09']} rows={['Mon']} values={[[1, 9]]} />,
  ],
  [
    'FunnelChart',
    ['funnel-chart-bar', 'funnel-chart-compare'],
    <FunnelChart
      key=""
      label="Tickets"
      title="Step"
      valueLabel="People"
      compareLabel="Last month"
      steps={[{ id: 'a', label: 'Search', value: 9, compare: 7 }]}
    />,
  ],
  [
    'TimeSeriesChart with lines',
    ['time-series-line', 'time-series-point', 'time-series-end-shape', 'chart-range', 'chart-threshold', 'chart-key'],
    <TimeSeriesChart
      key=""
      label="Late"
      height={120}
      times={[0, 1, 2, 3, 4, 5, 6]}
      range={[1, 2]}
      thresholds={[{ value: 9, label: 'Limit' }]}
      series={[{ id: 'a', label: 'Norvik', values: [1, 3, 2, null, 4, null, 5] }]}
    />,
  ],
  [
    'TimeSeriesChart with areas',
    ['time-series-area', 'chart-key'],
    <TimeSeriesChart
      key=""
      label="Late"
      height={120}
      times={[0, 1, 2]}
      series={[{ id: 'a', label: 'Norvik', type: 'area', values: [4, 5, 6] }]}
    />,
  ],
  [
    'TimeSeriesChart with bars',
    ['time-series-bar'],
    <TimeSeriesChart
      key=""
      label="Late"
      height={120}
      times={[0, 1, 2]}
      series={[{ id: 'a', label: 'Norvik', type: 'bar', values: [4, 5, 6] }]}
    />,
  ],
  [
    'BarChart',
    ['bar-chart-bar', 'chart-key'],
    <BarChart
      key=""
      label="Routes"
      title="Route"
      height={120}
      names={['Norvik', 'Skarholm']}
      series={[{ id: 'a', label: 'Deck', values: [4, 6] }]}
    />,
  ],
  [
    'Histogram',
    ['histogram-bar'],
    <Histogram
      key=""
      label="Late"
      title="Minutes"
      height={120}
      edges={[0, 5, 10]}
      series={[{ id: 'a', label: 'Deck', counts: [4, 6] }]}
    />,
  ],
  [
    'ScatterChart',
    ['scatter-point-shape'],
    <ScatterChart
      key=""
      label="Late"
      title="Crossing"
      height={120}
      x={{ label: 'People', min: 0, max: 10 }}
      y={{ label: 'Minutes', min: 0, max: 10 }}
      series={[{ id: 'a', label: 'Deck' }]}
      points={[{ id: 'a', label: 'One', x: 4, y: 6 }]}
    />,
  ],
  [
    'PieChart',
    ['pie-chart-slice', 'chart-key'],
    <PieChart
      key=""
      label="Tickets"
      title="Kind"
      valueLabel="Sold"
      height={120}
      slices={[
        { id: 'a', label: 'Deck', value: 4 },
        { id: 'b', label: 'Cabin', value: 6 },
      ]}
    />,
  ],
];

/** Each way to draw a series: a line has its dash, and a ground its pattern. */
const marks: [name: string, slot: string][] = [
  ['a line', 'time-series-line'],
  ['an area', 'time-series-area'],
  ['a bar', 'time-series-bar'],
];

describe.each(packagedDesigns)('in the colours of the system in $id', (design) => {
  test.each(parts)('people see each part of %s', async (_, names, element) => {
    await commands.emulateMedia({ forcedColors: 'active' });
    const { container } = await renderIn(design, <div style={{ width: 320 }}>{element}</div>);
    const frame = container.querySelector<HTMLElement>('div[style]')!;
    for (const name of names) {
      for (const [index, part] of slots(name).entries()) {
        /* oxlint-disable no-await-in-loop -- There is one page to take pictures of. */
        const before = await pixelsOf(frame);
        part.style.visibility = 'hidden';
        const after = await pixelsOf(frame);
        part.style.visibility = '';
        /* oxlint-enable no-await-in-loop */
        expect(changes(before, after), `${name} ${index}`).toBeGreaterThan(3);
      }
    }
  });

  test.each(marks)('two series are not the same, as %s', async (_, name) => {
    await commands.emulateMedia({ forcedColors: 'active' });
    const type = name.replace('time-series-', '') as 'area' | 'bar' | 'line';
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <TimeSeriesChart
          label="Late"
          height={120}
          times={[0, 1, 2]}
          series={[{ id: 'a', label: 'Norvik', color: 'blue', type, values: [4, 5, 6] }]}
        />
      </div>,
    );
    const own = slots(name)[0]!.closest<HTMLElement>('[data-color]')!;
    const key = slot('chart-key');
    const looks = [await pixelsOf(slot('chart-plot')), await pixelsOf(slot('chart-legend'))];
    own.dataset['color'] = 'orange';
    key.dataset['color'] = 'orange';
    expect(changes(looks[0]!, await pixelsOf(slot('chart-plot'))), 'in the chart').toBeGreaterThan(20);
    // The key of a line has the shape of its series too, and that is another element for each colour.
    if (type !== 'line') expect(changes(looks[1]!, await pixelsOf(slot('chart-legend'))), 'its key').toBeGreaterThan(3);
  });

  test('two kinds are not the same in the part that people chose', async () => {
    await commands.emulateMedia({ forcedColors: 'active' });
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <Histogram
          label="Late"
          title="Minutes"
          height={120}
          edges={[0, 5, 10]}
          range={[0, 10]}
          series={[{ id: 'a', label: 'Deck', color: 'blue', counts: [4, 6] }]}
        />
        <BarChart
          label="Routes"
          title="Route"
          height={120}
          names={['Norvik']}
          selected={0}
          series={[{ id: 'a', label: 'Deck', color: 'blue', values: [4] }]}
        />
      </div>,
    );
    for (const name of ['histogram-bar', 'bar-chart-bar']) {
      const bar = slots(name)[0]!;
      const inside = bar.closest<HTMLElement>('[data-slot="chart-plot"]')!;
      expect(bar.dataset['selected']).toBe('');
      /* oxlint-disable no-await-in-loop -- There is one page to take pictures of. */
      const before = await pixelsOf(inside);
      bar.closest<HTMLElement>('[data-color]')!.dataset['color'] = 'orange';
      expect(changes(before, await pixelsOf(inside)), name).toBeGreaterThan(20);
      /* oxlint-enable no-await-in-loop */
    }
  });

  test('little, much and nothing are not the same cell of a Heatmap', async () => {
    await commands.emulateMedia({ forcedColors: 'active' });
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <Heatmap label="Week" title="Hour" columns={['08', '09', '10']} rows={['Mon']} values={[[1, 9, null]]} />
      </div>,
    );
    const cell = slots('heatmap-cell')[0]!;
    const looks: Uint8ClampedArray[] = [await pixelsOf(slot('chart-plot'))];
    cell.dataset['step'] = '6';
    looks.push(await pixelsOf(slot('chart-plot')));
    delete cell.dataset['step'];
    cell.dataset['empty'] = '';
    looks.push(await pixelsOf(slot('chart-plot')));
    expect(changes(looks[0]!, looks[1]!), 'little and much').toBeGreaterThan(20);
    expect(changes(looks[0]!, looks[2]!), 'little and nothing').toBeGreaterThan(20);
    expect(changes(looks[1]!, looks[2]!), 'much and nothing').toBeGreaterThan(20);
  });
});
