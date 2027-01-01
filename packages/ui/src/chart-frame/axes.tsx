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
  /** How high the place of a name is. A long name takes as many lines as there are in it. */
  band?: number;
  /** Told how much room the largest label takes, so that the next ticks have it. `isNew` when all before that was wrong. */
  onMeasure: (room: number, isNew: boolean) => void;
}

/** Of one line of a text. `normal` is no number, and is about this much. */
function lineHeightOf(element: Element): number {
  const { lineHeight, fontSize } = getComputedStyle(element);
  return Number.parseFloat(lineHeight) || Number.parseFloat(fontSize) * 1.25;
}

/** The numbers, times or names along an axis. A screen reader gets them with each value. */
export function AxisLabels({ axis, ticks, size, band = 0, onMeasure }: AxisLabelsProps): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  const [largest, setLargest] = React.useState(0);
  const words = ticks.map(({ label }) => label).join('\n');
  React.useLayoutEffect(() => {
    const measure = (isNew: boolean): void => {
      const labels = [...(ref.current?.children ?? [])];
      // Only the browser knows how wide a word is. Down the side one line is enough: a longer name only takes what is free.
      const sizes = labels.map((label) => (axis === 'x' ? label.getBoundingClientRect().width : lineHeightOf(label)));
      const next = Math.max(0, ...sizes);
      setLargest((before) => (isNew ? next : Math.max(before, next)));
      onMeasure(next, isNew);
    };
    measure(false);
    // The words get another width when the font of the design comes.
    const measureAgain = (): void => measure(true);
    document.fonts.addEventListener('loadingdone', measureAgain);
    return () => document.fonts.removeEventListener('loadingdone', measureAgain);
  }, [words, axis, onMeasure]);
  // A name that is wider than the whole plot is cut off there.
  const half = Math.min(0.5, largest / 2 / size);
  const lines = largest > 0 ? Math.max(1, Math.floor(band / largest)) : 1;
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
    <div ref={ref} data-slot="chart-axis" data-axis={axis} data-band={band > 0 ? '' : undefined} aria-hidden="true">
      {shown.map(({ value, part, label, edge }) => (
        <span
          key={value}
          data-slot="chart-axis-label"
          data-edge={edge}
          style={{ '--ui-at': part, ...(axis === 'y' ? { '--ui-lines': lines } : {}) } as React.CSSProperties}
        >
          {/* Or "-20" is "20-" in a page that is read from the right. */}
          <bdi>{label}</bdi>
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
