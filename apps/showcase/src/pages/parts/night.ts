import { createTimeBuffer, type TimeBuffer } from '@helico-tech/ui/chart';
import * as React from 'react';
import { measureAt, nightStart, type Service, type ServiceMeasure, services, weekBefore } from '../../data/services';

const second = 1000;
const minute = 60 * second;

let opened: number | undefined;
/** The night starts at the same moment at each visit, and then it goes on as fast as a real one. */
export function nightNow(): number {
  opened ??= performance.now();
  return nightStart + performance.now() - opened;
}

/** The time in steps of `every` milliseconds. When people hold it, the time at which they did. */
export function useNightClock(heldAt: number | null, every: number): number {
  const [time, setTime] = React.useState(() => Math.floor(nightNow() / every) * every);
  React.useEffect(() => {
    if (heldAt !== null) return;
    const timer = setInterval(() => setTime(Math.floor(nightNow() / every) * every), every);
    return () => clearInterval(timer);
  }, [heldAt, every]);
  return heldAt ?? time;
}

/** The shorter the time, the more often a value comes: a minute shows ten of them each second. */
export const spans = [
  { id: '1m', label: 'Last minute', length: minute, step: second / 10 },
  { id: '15m', label: 'Last 15 minutes', length: 15 * minute, step: second },
  { id: '1h', label: 'Last hour', length: 60 * minute, step: 5 * second },
] as const;
export type Span = (typeof spans)[number];

export const chartedServices: readonly Service[] = [
  'ticket-api',
  'payments',
  'bookings',
  'seat-maps',
  'website',
  'sign-in',
].map((id) => services.find((service) => service.id === id)!);

export interface NightChart {
  service: Service;
  measure: ServiceMeasure;
  /** `now`, and `before` for the same time a week earlier. */
  buffer: TimeBuffer;
}

interface NightCharts {
  charts: readonly NightChart[];
  append: (until: number) => void;
}

function makeCharts({ length, step }: Span, calm: boolean, until: number): NightCharts {
  const capacity = length / step + 1;
  const charts = chartedServices.flatMap((service) =>
    (['requests', 'answer', 'errors', 'processor'] as const).map((measure) => ({
      service,
      measure,
      buffer: createTimeBuffer({ series: ['before', 'now'], capacity }),
    })),
  );
  let last = Math.floor(until / step) * step - length - step;
  const append = (end: number): void => {
    for (let time = last + step; time <= end; time += step) {
      for (const { service, measure, buffer } of charts) {
        buffer.append(time, {
          now: measureAt(service, measure, time, calm),
          before: weekBefore(service, measure, time),
        });
      }
      last = time;
    }
  };
  append(until);
  return { charts, append };
}

/**
 * All charts of the night. New values go on coming when people hold the picture, so nothing is missing after it. Another span
 * or night needs new ones: give the component a `key`.
 */
export function useNightCharts(span: Span, calm: boolean, heldAt: number | null): readonly NightChart[] {
  const [{ charts, append }] = React.useState(() => makeCharts(span, calm, heldAt ?? nightNow()));
  React.useEffect(() => {
    const timer = setInterval(() => append(nightNow()), span.step);
    return () => clearInterval(timer);
  }, [append, span]);
  return charts;
}
