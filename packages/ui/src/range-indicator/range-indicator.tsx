'use client';

import type * as React from 'react';
import { hasContent } from '../core/has-content';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { partOf } from '../core/part';
import { useCssVariables } from '../core/use-css-variables';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';
import type { rangeIndicatorSpec } from './range-indicator.spec';

type Flag = (typeof rangeIndicatorSpec.axes.flag)[number];

export interface RangeIndicatorProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** `null` for no value. */
  value: number | null;
  /** The ends of the line. */
  min: number;
  max: number;
  /** The normal range. One of them can be missing: "under 5". */
  low?: number;
  high?: number;
  /** A value to reach, as a mark on the line. */
  target?: number;
  /**
   * Outside the normal range it says so by itself. Give it when somebody else decides, such as a laboratory, or when the
   * value is `critical`.
   */
  flag?: Flag;
  /** What is measured, before the line. Without it give an `aria-label`: people then hear that with the value. */
  label?: string;
  /** `false` where the number already stands beside it. */
  showValue?: boolean;
  format?: Intl.NumberFormatOptions;
  size?: (typeof rangeIndicatorSpec.axes.size)[number];
}

/** A value against what is normal, one line high. For how much of something is used take `Meter`. */
export function RangeIndicator({
  value: ownValue,
  min,
  max,
  low,
  high,
  target,
  flag: ownFlag,
  label,
  showValue = true,
  format,
  size = 'md',
  'aria-label': ownName,
  ...props
}: RangeIndicatorProps): React.ReactElement {
  const { strings } = useDesign();
  const write = numberFormatter(useLocale(), format);
  const value = ownValue !== null && Number.isFinite(ownValue) ? ownValue : null;
  let flag: Flag = 'none';
  if (value !== null && low !== undefined && value < low) flag = 'low';
  if (value !== null && high !== undefined && value > high) flag = 'high';
  flag = ownFlag ?? flag;
  const words = { none: null, low: strings.rangeLow, high: strings.rangeHigh, critical: strings.rangeCritical }[flag];
  const track = useCssVariables<HTMLDivElement>({
    '--ui-part': value === null ? null : partOf(value, min, max),
    '--ui-range-start': partOf(low ?? min, min, max),
    '--ui-range-end': partOf(high ?? max, min, max),
    '--ui-range-target': target === undefined ? null : partOf(target, min, max),
  });
  // With one limit the other end of the line is only where the drawing stops, and no limit.
  let normal: string | null = null;
  if (low !== undefined && high !== undefined) normal = strings.rangeNormal;
  else if (low !== undefined) normal = strings.rangeNormalFrom;
  else if (high !== undefined) normal = strings.rangeNormalTo;
  const spoken = [
    value === null ? strings.noValue : write.format(value),
    words,
    normal && fill(normal, { low: write.format(low ?? min), high: write.format(high ?? max) }),
    target === undefined ? null : fill(strings.rangeTarget, { target: write.format(target) }),
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- It is drawn with CSS, and not a file.
      role="img"
      {...props}
      aria-label={[ownName ?? label, spoken].filter(Boolean).join(': ')}
      data-slot="range-indicator"
      data-size={size}
      data-flag={flag}
      data-empty={value === null ? '' : undefined}
    >
      {hasContent(label) ? <span data-slot="range-indicator-label">{label}</span> : null}
      <div {...track} data-slot="range-indicator-track">
        {normal === null ? null : <span data-slot="range-indicator-band" />}
        {target === undefined ? null : <span data-slot="range-indicator-target" />}
        {value === null ? null : <span data-slot="range-indicator-mark" />}
      </div>
      {showValue ? (
        <span data-slot="range-indicator-value">
          <FormattedNumber value={value} format={format} />
        </span>
      ) : null}
      {words === null ? null : <span data-slot="range-indicator-flag">{words}</span>}
    </div>
  );
}
