'use client';

import * as React from 'react';
import { dateFormatter, relativeFormatter, useLocale } from '../core/locale';
import { useNow } from '../core/use-now';
import { useDesign } from '../design/provider';

export interface RelativeTimeProps extends Omit<React.ComponentProps<'time'>, 'children' | 'dateTime' | 'ref'> {
  /** A `Date`, milliseconds, or text with a zone such as `2026-12-26T17:40:00+01:00`. */
  date: Date | number | string | null | undefined;
  /** `relative` says "3 minutes ago" or "in 2 hours", `date` writes the time itself. */
  mode?: 'date' | 'relative';
  /** `short` and `narrow` are for a table: "3 min. ago", "3m ago". How short that is depends on the language. */
  length?: 'long' | 'narrow' | 'short';
  /** From how many days on the date says more than the distance. */
  threshold?: number;
  /** For the date, as in `Intl.DateTimeFormat`. */
  format?: Intl.DateTimeFormatOptions;
  /** Leave it out to follow the clock. For a page about another day, and for pictures in tests. */
  now?: Date | number;
  /** Leave them out to follow the `DesignProvider`. */
  timeZone?: string;
  locale?: string;
}

const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;
const defaultFormat: Intl.DateTimeFormatOptions = { dateStyle: 'medium' };
const exactFormat: Intl.DateTimeFormatOptions = { dateStyle: 'full', timeStyle: 'short' };

/** The largest unit that fits. Under a minute is "now", because the clock moves only twice a minute. */
function distance(seconds: number): [value: number, unit: Intl.RelativeTimeFormatUnit] {
  const size = Math.abs(seconds);
  if (size < minute) return [0, 'second'];
  // `trunc`, so that 1 hour and 50 minutes is not "2 hours ago".
  if (size < hour) return [Math.trunc(seconds / minute), 'minute'];
  if (size < day) return [Math.trunc(seconds / hour), 'hour'];
  return [Math.trunc(seconds / day), 'day'];
}

/**
 * When something was or will be, in the language and the zone of the page. It keeps up with the clock, and the exact time
 * shows under a pointer.
 */
export function RelativeTime({
  date,
  mode = 'relative',
  length = 'long',
  threshold = 7,
  format = defaultFormat,
  now,
  timeZone: ownZone,
  locale: ownLocale,
  ...props
}: RelativeTimeProps): React.ReactElement {
  const { strings, timeZone: pageZone } = useDesign();
  const timeZone = ownZone ?? pageZone;
  const locale = useLocale(ownLocale);
  const ref = React.useRef<HTMLTimeElement>(null);
  // Milliseconds are the same in every render, and a `Date` is not.
  const time = date === null || date === undefined ? Number.NaN : new Date(date).getTime();
  const clock = useNow(now === undefined && mode === 'relative' ? undefined : Number(now ?? 0));
  const isEmpty = Number.isNaN(time);

  let text = '';
  let exact: string | undefined;
  if (!isEmpty) {
    const seconds = (time - clock) / 1000;
    exact = dateFormatter(locale, { ...exactFormat, timeZone }).format(time);
    text =
      mode === 'date' || Math.abs(seconds) >= threshold * day
        ? dateFormatter(locale, { ...format, timeZone }).format(time)
        : relativeFormatter(locale, { style: length, numeric: 'auto' }).format(...distance(seconds));
  }

  // The clock and the zone of a server are others than here. React keeps what the server wrote, so put it right.
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element || isEmpty) return;
    if (element.textContent !== text) element.textContent = text;
    if (exact !== undefined) element.title = exact;
  }, [isEmpty, text, exact]);

  if (isEmpty) {
    return (
      <time {...props} data-slot="relative-time" data-empty="">
        <span aria-hidden="true">–</span>
        <span data-visually-hidden="">{strings.noValue}</span>
      </time>
    );
  }
  return (
    <time
      title={exact}
      {...props}
      ref={ref}
      dateTime={new Date(time).toISOString()}
      data-slot="relative-time"
      suppressHydrationWarning
    >
      {text}
    </time>
  );
}
