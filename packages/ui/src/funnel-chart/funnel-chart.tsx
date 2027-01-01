'use client';

import * as React from 'react';
import { ChartFrame, type WholeChartOptions } from '../chart-frame/chart-frame';
import { boxStyle, SeriesMarks } from '../chart-frame/plot';
import { extentOf } from '../core/chart/reduce';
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

export interface FunnelChartProps extends WholeChartOptions {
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

/** What a letter of small text takes, and a bit more. Too much only means that a wide chart has the short words. */
const letterWidth = 8;

const isNumber = (value: number | null | undefined): value is number =>
  value !== null && value !== undefined && Number.isFinite(value);

/** How many go on from each step to the next, and where most of them stop. */
export function FunnelChart({
  steps,
  title,
  valueLabel,
  compareLabel,
  format,
  onSelect,
  // Without the names nobody knows what the second bar is.
  legend = compareLabel === undefined ? 'none' : 'top',
  ...props
}: FunnelChartProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const percent = { style: 'percent', maximumFractionDigits: 1 } as const;
  const [room, setRoom] = React.useState(0);
  const first = steps[0]?.value ?? 0;
  const compared = compareLabel === undefined ? [] : steps.map(({ compare }) => compare ?? null);
  const most = extentOf(
    steps.map(({ value }) => value),
    compared,
  )?.[1];
  const ofFirst = (index: number): number | null => (first > 0 ? steps[index]!.value / first : null);
  const ofPrevious = (index: number): number | null => {
    const before = steps[index - 1]?.value;
    return before ? steps[index]!.value / before : null;
  };
  /** On a phone only the number: a part of the words would say less. The table has their name. */
  const sayLeft = (index: number, width: number): string | null => {
    const part = ofPrevious(index);
    if (!isNumber(part)) return null;
    const share = numberFormatter(locale, percent).format(part);
    const words = fill(strings.funnelFromPrevious, { share });
    return words.length * letterWidth > width ? share : words;
  };
  return (
    <ChartFrame
      {...props}
      legend={legend}
      mark="bar"
      canHide={false}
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
      {(plot) => (
        <>
          {plot.series.map((one) => (
            <SeriesMarks key={one.id} plot={plot} series={one}>
              {steps.map((step, index) => {
                const value = one.id === 'compare' ? step.compare : step.value;
                if (value === null || value === undefined) return null;
                const band = plot.y.band;
                const top = plot.y.at(index) - band / 2;
                /** From the side where people begin to read. A letter is as wide as one of the bar. */
                const place = (
                  from: number,
                  height: number,
                  part = partOf(value, 0, most ?? 0),
                ): React.CSSProperties => ({
                  ...boxStyle(plot, { left: 0, top: top + from * band, width: 0, height: height * band }),
                  left: undefined,
                  insetInlineStart: 0,
                  width: `calc(max(0px, 100% - ${room}px) * ${part})`,
                });
                if (one.id === 'compare') {
                  return <span key={step.id} data-slot="funnel-chart-compare" style={place(0.7, 0.1)} />;
                }
                return (
                  <React.Fragment key={step.id}>
                    {/* Between this bar and the one before it, so that nobody asks which two it compares. */}
                    {index > 0 ? (
                      <span data-slot="funnel-chart-loss" style={{ ...place(0, 0.3), width: '100%' }}>
                        <bdi>{sayLeft(index, plot.width)}</bdi>
                      </span>
                    ) : null}
                    {/* Its middle is that of the band, where the name of the step stands. */}
                    <span data-slot="funnel-chart-bar" style={place(0.32, 0.36)}>
                      <span data-slot="funnel-chart-value">
                        <FormattedNumber value={value} format={format} />
                      </span>
                    </span>
                  </React.Fragment>
                );
              })}
            </SeriesMarks>
          ))}
          <MeasureValues onMeasure={setRoom} />
        </>
      )}
    </ChartFrame>
  );
}

/** Use the width of the formatted labels, not the width of the same number of zeros. */
function MeasureValues({ onMeasure }: { onMeasure: (width: number) => void }): React.ReactElement {
  const ref = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const values = ref.current?.parentElement?.querySelectorAll('[data-slot="funnel-chart-value"]') ?? [];
    const measure = (): void => {
      const width = Math.max(0, ...Array.from(values, (value) => value.getBoundingClientRect().width));
      onMeasure(Math.ceil(width));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const value of values) observer.observe(value, { box: 'border-box' });
    return () => observer.disconnect();
  });
  return <i ref={ref} hidden />;
}
