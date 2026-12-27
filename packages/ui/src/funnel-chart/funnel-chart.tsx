'use client';

import * as React from 'react';
import { ChartFrame, type ChartOptions } from '../chart-frame/chart-frame';
import { boxStyle, SeriesMarks } from '../chart-frame/plot';
import { partOf } from '../core/part';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';

export interface FunnelStep {
  id: string;
  label: string;
  value: number;
  /** The same step in the period before, or of another group. */
  compare?: number | null;
}

export interface FunnelChartProps extends Omit<
  ChartOptions,
  'defaultHiddenSeries' | 'hiddenSeries' | 'onHiddenSeriesChange'
> {
  steps: readonly FunnelStep[];
  /** What the steps are: "Step". */
  title: string;
  /** What is counted: "Visitors". */
  valueLabel: string;
  /** What `compare` is: "Last month". */
  compareLabel?: string;
  format?: Intl.NumberFormatOptions;
  onSelect?: (id: string) => void;
}

/** The number of the longest bar needs room beside it. */
const widest = 0.82;

/** How many go on from each step to the next, and where most of them stop. */
export function FunnelChart({
  steps,
  title,
  valueLabel,
  compareLabel,
  format,
  onSelect,
  legend = 'none',
  ...props
}: FunnelChartProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const percent = { style: 'percent', maximumFractionDigits: 1 } as const;
  const first = steps[0]?.value ?? 0;
  const most = Math.max(first, ...steps.map(({ value, compare }) => Math.max(value, compare ?? 0)));
  const ofFirst = (index: number): number | null => (first > 0 ? steps[index]!.value / first : null);
  const ofPrevious = (index: number): number | null => {
    const before = steps[index - 1]?.value;
    return before ? steps[index]!.value / before : null;
  };
  const say = (text: string, share: number | null): string | null =>
    share === null ? null : fill(text, { share: numberFormatter(locale, percent).format(share) });
  return (
    <ChartFrame
      {...props}
      legend={legend}
      mark="bar"
      series={[
        { id: 'value', label: valueLabel },
        ...(compareLabel === undefined ? [] : [{ id: 'compare', label: compareLabel, color: 'gray' } as const]),
      ]}
      y={{ type: 'band', names: steps.map(({ label }) => label) }}
      along="y"
      dots={false}
      onSelect={onSelect && (({ index }) => onSelect(steps[index]!.id))}
      readout={{
        count: steps.length,
        title,
        nameOf: (index) => steps[index]!.label,
        columns: [
          { id: 'value', label: valueLabel, format },
          { id: 'previous', label: strings.funnelPrevious, format: percent },
          { id: 'first', label: strings.funnelFirst, format: percent },
          ...(compareLabel === undefined ? [] : [{ id: 'compare', label: compareLabel, format }]),
        ],
        valueOf: (id, index) => {
          if (id === 'previous') return ofPrevious(index);
          if (id === 'first') return ofFirst(index);
          return steps[index]![id === 'compare' ? 'compare' : 'value'];
        },
      }}
    >
      {(plot) =>
        plot.series.map((one) => (
          <SeriesMarks key={one.id} plot={plot} series={one}>
            {steps.map((step, index) => {
              const value = one.id === 'compare' ? step.compare : step.value;
              if (value === null || value === undefined) return null;
              const band = plot.y.band;
              const top = plot.y.at(index) - band / 2;
              const width = partOf(value, 0, most) * widest * plot.width;
              const place = (from: number, height: number, length = width): React.CSSProperties =>
                boxStyle(plot, {
                  left: plot.mirrored ? plot.width - length : 0,
                  top: top + from * band,
                  width: length,
                  height: height * band,
                });
              if (one.id === 'compare') {
                return <span key={step.id} data-slot="funnel-chart-compare" style={place(0.48, 0.1)} />;
              }
              return (
                <React.Fragment key={step.id}>
                  <span data-slot="funnel-chart-bar" style={place(0.04, 0.42)}>
                    <span data-slot="funnel-chart-value">
                      <FormattedNumber value={value} format={format} />
                    </span>
                  </span>
                  {index > 0 ? (
                    <span data-slot="funnel-chart-loss" style={place(0.6, 0.4, plot.width)}>
                      {say(strings.funnelFromPrevious, ofPrevious(index))}
                    </span>
                  ) : null}
                </React.Fragment>
              );
            })}
          </SeriesMarks>
        ))
      }
    </ChartFrame>
  );
}
