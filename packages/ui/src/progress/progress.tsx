'use client';

import { Progress as BaseProgress } from '@base-ui/react/progress';
import type * as React from 'react';
import { useChoiceSize } from '../core/control-size';
import { hasContent } from '../core/has-content';
import { usePart } from '../core/part';
import { type ShownValue, useValueText } from '../core/shown-value';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';
import type { progressSpec } from './progress.spec';

type Axes = typeof progressSpec.axes;

export interface ProgressProps extends Omit<
  React.ComponentProps<typeof BaseProgress.Root>,
  'children' | 'getAriaValueText' | 'locale' | 'render' | 'value'
> {
  /** `null` while nobody knows how long it takes. Something that is no number, such as 0 of 0, is the same. */
  value: number | null;
  min?: number;
  max?: number;
  /** What is going on: "Sending 3 files". Without it, give an `aria-label`. */
  label?: React.ReactNode;
  /** `total` writes "3 of 12", `value` only the number. A small ring has no room for it. */
  showValue?: ShownValue;
  /** For `value` and `total`. */
  format?: Intl.NumberFormatOptions;
  /** A `ring` takes little room, in a row or on a button. */
  shape?: Axes['shape'][number];
  /** Leave it out to follow the container. */
  size?: Axes['size'][number];
}

/** How far a task is. For an amount that goes up and down use `Meter`, for a short wait `Spinner`. */
export function Progress({
  value: ownValue,
  min = 0,
  max = 100,
  label,
  showValue = 'percent',
  format,
  shape = 'bar',
  size,
  ...props
}: ProgressProps): React.ReactElement {
  const { strings } = useDesign();
  const inherited = useChoiceSize();
  const value = Number.isFinite(ownValue) ? ownValue : null;
  const { part, text } = useValueText(value ?? min, min, max, showValue, format);
  const line = usePart(value === null ? null : part);
  // Lengths of a line that is 1 long. As an attribute no content policy blocks it.
  const dash = value === null ? 0.25 : part;
  return (
    <BaseProgress.Root
      {...props}
      value={value}
      min={min}
      max={max}
      getAriaValueText={() => (value === null ? strings.loading : text)}
      data-slot="progress"
      data-shape={shape}
      data-size={size ?? inherited}
      data-labelled={hasContent(label) ? '' : undefined}
    >
      {hasContent(label) ? <BaseProgress.Label data-slot="progress-label">{label}</BaseProgress.Label> : null}
      {shape === 'ring' ? (
        <svg data-slot="progress-ring" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <circle data-slot="progress-ring-rest" cx="16" cy="16" r="13" pathLength="1" />
          {/* A line with round ends would show a dot where nothing is done yet. */}
          {dash > 0 ? (
            <circle
              data-slot="progress-ring-value"
              cx="16"
              cy="16"
              r="13"
              pathLength="1"
              strokeDasharray={`${dash} 1`}
            />
          ) : null}
        </svg>
      ) : (
        <BaseProgress.Track data-slot="progress-track" {...line}>
          {/* Not the width that Base UI gives it: a design may round it to whole blocks. */}
          <BaseProgress.Indicator
            data-slot="progress-indicator"
            style={{ width: undefined, height: undefined, insetInlineStart: undefined }}
          />
        </BaseProgress.Track>
      )}
      {value === null || showValue === 'none' ? null : (
        <span data-slot="progress-value">
          {showValue === 'total' ? <FormattedNumber value={value} total={max} format={format} /> : <bdi>{text}</bdi>}
        </span>
      )}
    </BaseProgress.Root>
  );
}
