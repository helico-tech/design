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
  /**
   * Keeps room for this many digits behind the point, so that the points of a column stand below each other when its numbers
   * have different ones: 1,200 yen, 80.50 euro and 3.125 dinar. Give the most of the column, here 3. Nobody hears or copies
   * the room. In a cell with `align: 'end'`.
   */
  decimalRoom?: number;
  /** Writes "512 of 640". The design makes the first number the one that people see first. Nothing leaves it out. */
  total?: number | null;
  /** Leave it out to follow the `DesignProvider`. */
  locale?: string;
}

const isMissing = (value: number | null | undefined): value is null | undefined =>
  value === null || value === undefined || Number.isNaN(value);

const joined = (some: readonly Intl.NumberFormatPart[]): string => some.map((part) => part.value).join('');

function roomFor(writer: Intl.NumberFormat, digits: number, separator?: string): string {
  const { locale, numberingSystem } = writer.resolvedOptions();
  const tenth = numberFormatter(locale, { numberingSystem, minimumFractionDigits: 1 }).formatToParts(0);
  const zero = tenth.find(({ type }) => type === 'fraction')?.value ?? '0';
  const point = separator ?? tenth.find(({ type }) => type === 'decimal')?.value ?? '.';
  return point + zero.repeat(digits);
}

/** Give the fraction the same starting point regardless of how many digits are drawn. */
function withRoom(writer: Intl.NumberFormat, value: number, room: number): React.ReactNode {
  const parts = writer.formatToParts(value);
  const first = parts.findIndex(({ type }) => type === 'integer');
  if (first < 0) return joined(parts);
  const last = parts.findLastIndex(({ type }) => type === 'integer');
  const fraction = parts[last + 1]?.type === 'decimal' ? joined(parts.slice(last + 1, last + 3)) : '';
  const point = parts.find(({ type }) => type === 'decimal')?.value;
  return (
    <>
      {joined(parts.slice(0, first))}
      <span dir="ltr">
        {joined(parts.slice(first, last + 1))}
        <span data-slot="formatted-number-decimal">
          {fraction && <span>{fraction}</span>}
          <span data-slot="formatted-number-room" aria-hidden="true">
            {roomFor(writer, room, point)}
          </span>
        </span>
      </span>
      {joined(parts.slice(last + (fraction ? 3 : 1)))}
    </>
  );
}

/** A number, money, a percentage or a size in the language of the page, with digits of one width. */
export function FormattedNumber({
  value,
  format,
  decimalRoom = 0,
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
        {decimalRoom > 0 ? (
          <span data-slot="formatted-number-room" aria-hidden="true">
            {roomFor(writer, decimalRoom)}
          </span>
        ) : null}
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
      <span data-slot="formatted-number-value">
        {decimalRoom > 0 ? withRoom(writer, value, decimalRoom) : writer.format(value)}
      </span>
      {words(after)}
    </span>
  );
}
