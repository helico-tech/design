'use client';

import { Meter as BaseMeter } from '@base-ui/react/meter';
import type * as React from 'react';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { hasContent } from '../core/has-content';
import { usePart } from '../core/part';
import { type ShownValue, useValueText } from '../core/shown-value';
import { toneSigns } from '../core/status';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';
import { Icon } from '../icons/icon';
import type { meterSpec } from './meter.spec';

export type MeterTone = (typeof meterSpec.axes.tone)[number];

export interface MeterLimits {
  warning?: number;
  danger?: number;
}

export interface MeterProps extends Omit<
  React.ComponentProps<typeof BaseMeter.Root>,
  'children' | 'getAriaValueText' | 'locale' | 'render'
> {
  /** Something that is no number becomes a dash, and people hear "No value". */
  value: number;
  min?: number;
  max?: number;
  /** Above the line. Without it, as in a table, the value stands after the line, and it needs an `aria-label`. */
  label?: React.ReactNode;
  /** `total` writes "512 of 640", `value` only the number. */
  showValue?: ShownValue;
  /** For `value` and `total`. */
  format?: Intl.NumberFormatOptions;
  /**
   * From these values on it is a warning or a problem. When little is bad, as with fuel, give a `danger` that is lower than
   * `warning`.
   */
  limits?: MeterLimits;
  /** When the app knows better than `limits`. */
  tone?: MeterTone;
  /** What the tone means here, for example "Almost full". Shown below the line, and part of what people hear. */
  message?: string;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
}

function toneFor(value: number, { warning, danger }: MeterLimits): MeterTone {
  const lowIsBad = warning !== undefined && danger !== undefined && danger < warning;
  const reached = (limit: number | undefined): boolean =>
    limit !== undefined && (lowIsBad ? value <= limit : value >= limit);
  if (reached(danger)) return 'danger';
  return reached(warning) ? 'warning' : 'neutral';
}

/** An amount within a range, such as seats that are taken. For work that goes on until it is done use `Progress`. */
export function Meter({
  value,
  min = 0,
  max = 100,
  label,
  showValue = 'percent',
  format,
  limits,
  tone: ownTone,
  message,
  size,
  ...props
}: MeterProps): React.ReactElement {
  const { strings } = useDesign();
  const choiceSize = useChoiceSize(size);
  const { part, text } = useValueText(value, min, max, showValue, format);
  const line = usePart(part);
  const isEmpty = !Number.isFinite(value);
  const tone = ownTone ?? (limits && !isEmpty ? toneFor(value, limits) : 'neutral');
  const sign = tone === 'neutral' ? undefined : toneSigns[tone];
  const meaning = message ?? (sign && strings[sign.word]);
  return (
    <BaseMeter.Root
      {...props}
      // A meter must say where it stands. What people hear is the text.
      value={isEmpty ? min : value}
      min={min}
      max={max}
      getAriaValueText={() => (meaning ? `${text}, ${meaning}` : text)}
      data-slot="meter"
      data-tone={tone}
      data-size={choiceSize}
      data-labelled={hasContent(label) ? '' : undefined}
    >
      {hasContent(label) ? <BaseMeter.Label data-slot="meter-label">{label}</BaseMeter.Label> : null}
      <BaseMeter.Track data-slot="meter-track" {...line}>
        {/* Not the width that Base UI gives it: a design may round it to whole blocks. */}
        <BaseMeter.Indicator
          data-slot="meter-indicator"
          style={{ width: undefined, height: undefined, insetInlineStart: undefined }}
        />
      </BaseMeter.Track>
      {showValue === 'none' && !sign ? null : (
        <span data-slot="meter-value">
          {sign ? <Icon name={sign.icon} /> : null}
          {showValue === 'total' || (isEmpty && showValue !== 'none') ? (
            <FormattedNumber value={isEmpty ? null : value} total={max} format={format} />
          ) : null}
          {/* `bdi`: or a page from right to left would show "km/h 12". */}
          {!isEmpty && (showValue === 'value' || showValue === 'percent') ? <bdi>{text}</bdi> : null}
        </span>
      )}
      {message ? <span data-slot="meter-message">{message}</span> : null}
    </BaseMeter.Root>
  );
}
