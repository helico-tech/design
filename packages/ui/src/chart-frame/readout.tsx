'use client';

import * as React from 'react';
import { useFocusAfterRemoval } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';
import { Pagination } from '../pagination/pagination';
import { Table } from '../table/table';
import type { ChartCursor } from './cursor';
import type { DrawnSeries } from './legend';

/** One value of a place: a column of the table, a row of the tooltip. */
export interface ChartColumn {
  id: string;
  label: string;
  format?: Intl.NumberFormatOptions;
}

/** The data in words. The tooltip, the table and what people hear all come from here, so they cannot say other things. */
export interface ChartReadout {
  /** How many places there are along the axis. */
  count: number;
  /** What the places are, for the first column of the table: "Time", "Route". */
  title: string;
  /** The whole name of a place. */
  nameOf: (index: number) => string;
  /** What each place has. Leave it out for one value of each series. */
  columns?: readonly ChartColumn[];
  /** Of a series or a column. `null` for no value. */
  valueOf: (id: string, index: number) => number | null | undefined;
  format?: Intl.NumberFormatOptions;
  /** Something that people must know about a place: "not complete yet". `series` when they are at only one of them. */
  noteOf?: (index: number, series: string | null) => string | undefined;
}

/** What to say of a place. With `only` just the series that the place is about. */
export function columnsOf(
  { columns, format }: ChartReadout,
  series: readonly DrawnSeries[],
  only: string | null = null,
): readonly (ChartColumn & Partial<Pick<DrawnSeries, 'color' | 'mark'>>)[] {
  if (columns) return columns.map((column) => Object.assign({ format }, column));
  return series.filter(({ id }) => only === null || id === only).map((one) => Object.assign({ format }, one));
}

/** A table draws all its rows, and a chart easily has thousands of them. */
const pageSize = 100;

export function ChartTable({
  label,
  readout,
  series,
  isSeen,
}: {
  label: string;
  readout: ChartReadout;
  series: readonly DrawnSeries[];
  /** The table has what the chart shows, and not what is before its first time. */
  isSeen: (index: number) => boolean;
}): React.ReactElement {
  const [page, setPage] = React.useState(1);
  const part = useFocusAfterRemoval<HTMLDivElement>(undefined);
  const places = Array.from({ length: readout.count }, (_, index) => index).filter(isSeen);
  const pageCount = Math.max(1, Math.ceil(places.length / pageSize));
  // There may be fewer values than a moment ago.
  const shown = Math.min(page, pageCount);
  const rows = places.slice((shown - 1) * pageSize, shown * pageSize);
  return (
    <div ref={part} data-slot="chart-table">
      <Table
        fill
        stickyHeader
        narrow="table"
        rowHeight="xs"
        label={label}
        rows={rows}
        getRowId={String}
        columns={[
          {
            id: 'name',
            header: readout.title,
            rowHeader: true,
            cell: (index) => {
              const note = readout.noteOf?.(index, null);
              return note ? `${readout.nameOf(index)} (${note})` : readout.nameOf(index);
            },
          },
          ...columnsOf(readout, series).map(({ id, label: header, format }) => ({
            // The app chooses it, and it may be "name".
            id: `value ${id}`,
            header,
            align: 'end' as const,
            // oxlint-disable-next-line react/no-unstable-nested-components -- The table calls it as a function.
            cell: (index: number) => <FormattedNumber value={readout.valueOf(id, index)} format={format} />,
          })),
        ]}
      />
      {pageCount > 1 ? <Pagination page={shown} pageCount={pageCount} onPageChange={setPage} /> : null}
    </div>
  );
}

/**
 * Says the place that the keys reached, when they stop for a moment: somebody who holds a key hears the end and not every step.
 * Nothing for the pointer: people who use it see the tooltip.
 */
export function ChartLive({
  readout,
  series,
  cursor,
  nameAt,
}: {
  readout: ChartReadout;
  series: readonly DrawnSeries[];
  cursor: ChartCursor;
  /** The name of a value on the axis, for the part that people choose. */
  nameAt: (value: number) => string;
}): React.ReactElement {
  const ref = React.useRef<HTMLSpanElement>(null);
  const { strings } = useDesign();
  const locale = useLocale();
  // With the values of that moment. A chart that is live draws again and again, and may not start the wait again.
  const said = React.useRef<string | undefined>(undefined);
  const say = React.useEffectEvent(() => {
    const { place, via, drag } = cursor.get();
    if (!ref.current) return;
    said.current = undefined;
    if (!place || via !== 'keys' || place.index >= readout.count) {
      ref.current.textContent = '';
      return;
    }
    if (drag) {
      const [from, to] = drag.toSorted((one, other) => one - other);
      ref.current.textContent = fill(strings.chartRange, { from: nameAt(from!), to: nameAt(to!) });
      return;
    }
    const write = (value: number | null | undefined, format?: Intl.NumberFormatOptions): string =>
      value === null || value === undefined || !Number.isFinite(value)
        ? strings.noValue
        : numberFormatter(locale, format).format(value);
    const note = readout.noteOf?.(place.index, place.series);
    said.current = note;
    const values = columnsOf(readout, series, place.series).map(
      ({ id, label, format }) => `${label} ${write(readout.valueOf(id, place.index), format)}`,
    );
    ref.current.textContent = `${readout.nameOf(place.index)}${note ? `, ${note}` : ''}: ${values.join(', ')}`;
  });
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = cursor.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => say(), 150);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [cursor]);
  // Enter may have chosen the place, and people must hear that it worked. New values alone are not said again.
  React.useEffect(() => {
    const { place, drag } = cursor.get();
    if (!ref.current?.textContent || !place || drag || place.index >= readout.count) return;
    if (readout.noteOf?.(place.index, place.series) !== said.current) say();
  });
  return <span ref={ref} data-visually-hidden="" aria-live="polite" />;
}
