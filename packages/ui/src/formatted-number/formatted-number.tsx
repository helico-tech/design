'use client';

import type * as React from 'react';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useDesign } from '../design/provider';

export interface FormattedNumberProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  /** Nothing, or something that is no number, becomes a dash, and people hear "No value". It never becomes 0. */
  value: number | null | undefined;
  /**
   * As in `Intl.NumberFormat`. Numbers below each other need the same `minimumFractionDigits`, or their points do not
   * line up. A change shows its plus with `signDisplay: 'exceptZero'`.
   */
  format?: Intl.NumberFormatOptions;
  /** Writes "512 of 640". The design makes the first number the one that people see first. Nothing leaves it out. */
  total?: number | null;
  /** Leave it out to follow the `DesignProvider`. */
  locale?: string;
}

const isMissing = (value: number | null | undefined): value is null | undefined =>
  value === null || value === undefined || Number.isNaN(value);

/** A number, money, a percentage or a size in the language of the page, with digits of one width. */
export function FormattedNumber({
  value,
  format,
  total,
  locale: ownLocale,
  ...props
}: FormattedNumberProps): React.ReactElement {
  const { strings } = useDesign();
  const writer = numberFormatter(useLocale(ownLocale), format);
  if (isMissing(value)) {
    return (
      <span {...props} data-slot="formatted-number" data-empty="">
        <span aria-hidden="true">–</span>
        <span data-visually-hidden="">{strings.noValue}</span>
      </span>
    );
  }
  // A language may say the whole first.
  const [before = '', after = ''] = isMissing(total) ? [] : strings.ofTotal.split('{value}');
  const words = (text: string): React.ReactNode =>
    text ? (
      <span data-slot="formatted-number-rest">
        {fill(text, { total: isMissing(total) ? '' : writer.format(total) })}
      </span>
    ) : null;
  return (
    <span {...props} data-slot="formatted-number">
      {words(before)}
      <span data-slot="formatted-number-value">{writer.format(value)}</span>
      {words(after)}
    </span>
  );
}
