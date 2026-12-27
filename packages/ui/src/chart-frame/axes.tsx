'use client';

import * as React from 'react';
import type { ElementSize } from '../core/chart/use-size';
import { PlotLines } from './plot';
import type { ChartScale, ChartTick } from './scales';

export interface AxisLabelsProps {
  axis: 'x' | 'y';
  ticks: readonly ChartTick[];
  /** The width or the height of the plot. */
  size: number;
  /** Told how much room the largest label takes, so that the next ticks have it. */
  onMeasure: (room: number) => void;
}

/** The numbers, times or names along an axis. A screen reader gets them with each value. */
export function AxisLabels({ axis, ticks, size, onMeasure }: AxisLabelsProps): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  const [largest, setLargest] = React.useState(0);
  const words = ticks.map(({ label }) => label).join('\n');
  React.useLayoutEffect(() => {
    const measure = (): void => {
      const labels = [...(ref.current?.children ?? [])];
      const sizes = labels.map((label) => label.getBoundingClientRect()[axis === 'x' ? 'width' : 'height']);
      const next = Math.max(0, ...sizes);
      // Only the browser knows how wide a word is.
      setLargest((before) => Math.max(before, next));
      onMeasure(next);
    };
    measure();
    // The words get another width when the font of the design comes.
    document.fonts.addEventListener('loadingdone', measure);
    return () => document.fonts.removeEventListener('loadingdone', measure);
  }, [words, axis, onMeasure]);
  const half = largest / 2 / size;
  // Along the x axis a label at the edge moves inside, and then it may lie on the one beside it.
  const shown: (ChartTick & { edge?: 'end' | 'start' })[] = [];
  let free = Number.NEGATIVE_INFINITY;
  for (const tick of ticks.toSorted((one, other) => one.part - other.part)) {
    if (axis === 'y') {
      shown.push(tick);
      continue;
    }
    const place = Math.min(1 - half, Math.max(half, tick.part));
    if ((place - half) * size < free) continue;
    free = (place + half) * size + 4;
    shown.push({ ...tick, edge: tick.part < half ? 'start' : tick.part > 1 - half ? 'end' : undefined });
  }
  return (
    <div ref={ref} data-slot="chart-axis" data-axis={axis} aria-hidden="true">
      {shown.map(({ value, part, label, edge }) => (
        <span
          key={value}
          data-slot="chart-axis-label"
          data-edge={edge}
          style={{ '--ui-at': part } as React.CSSProperties}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

/** On half a pixel a line of 1 px is sharp. */
const sharp = (part: number, size: number): number => Math.min(size - 0.5, Math.round(part * size) + 0.5);

/** Lines at the ticks of an axis with numbers. Beside a band there is nothing to read off. */
export function GridLines({
  plot,
  x,
  y,
}: {
  plot: ElementSize;
  x: ChartScale | null;
  y: ChartScale | null;
}): React.ReactElement {
  return (
    <PlotLines plot={plot} data-slot="chart-grid">
      {(x?.ticks ?? []).map(({ value, part }) => (
        <line
          key={`x ${value}`}
          x1={sharp(part, plot.width)}
          x2={sharp(part, plot.width)}
          y1={0}
          y2={plot.height}
          data-slot="chart-grid-line"
          data-axis="x"
          data-zero={value === 0 ? '' : undefined}
        />
      ))}
      {(y?.ticks ?? []).map(({ value, part }) => (
        <line
          key={`y ${value}`}
          x1={0}
          x2={plot.width}
          y1={sharp(part, plot.height)}
          y2={sharp(part, plot.height)}
          data-slot="chart-grid-line"
          data-axis="y"
          data-zero={value === 0 ? '' : undefined}
        />
      ))}
    </PlotLines>
  );
}
