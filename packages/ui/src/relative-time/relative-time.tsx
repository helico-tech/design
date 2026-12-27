'use client';

import * as React from 'react';
import { dateFormatter, relativeFormatter, useLocale } from '../core/locale';
import { useNow } from '../core/use-now';
import { useDesign } from '../design/provider';

export interface RelativeTimeProps extends Omit<React.ComponentProps<'time'>, 'children' | 'dateTime'> {
  /** A `Date`, milliseconds, or text with a zone such as `2026-12-26T17:40:00+01:00`. */
  date: Date | number | string | null | undefined;
  /** `relative` says "3 minutes ago" or "in 2 hours", `date` writes the time itself. */
  mode?: 'date' | 'relative';
  /** `short` and `narrow` are for a table: "3 min. ago", "3m ago". How short that is depends on the language. */
  length?: 'long' | 'narrow' | 'short';
  /** From how many days on the date says more than the distance. */
  threshold?: number;
  /** For the date, as in `Intl.DateTimeFormat`. A `timeZone` in it is that of the whole time. */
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
/** Written as 2026-12-26, whatever the language of the page. */
const dayFormat: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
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

/** The date in a zone, as a number that counts days. */
const calendarDay = (time: number, timeZone: string | undefined): number =>
  Date.parse(dateFormatter('en-CA', { ...dayFormat, timeZone }).format(time)) / (day * 1000);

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
  title: ownTitle,
  ref,
  ...props
}: RelativeTimeProps): React.ReactElement {
  const { strings, timeZone: pageZone } = useDesign();
  const timeZone = ownZone ?? format.timeZone ?? pageZone;
  const locale = useLocale(ownLocale);
  const elementRef = React.useRef<HTMLTimeElement>(null);
  React.useImperativeHandle(ref, () => elementRef.current!, []);
  // Milliseconds are the same in every render, and a `Date` is not.
  const time = date === null || date === undefined ? Number.NaN : new Date(date).getTime();
  // A `now` that is no time is as good as none.
  const fixed = now === undefined || Number.isNaN(Number(now)) ? undefined : Number(now);
  const clock = useNow(mode === 'relative' ? fixed : (fixed ?? 0));
  const isEmpty = Number.isNaN(time);

  let text = '';
  let title = ownTitle;
  if (!isEmpty) {
    const seconds = (time - clock) / 1000;
    const [value, unit] = distance(seconds);
    // "Yesterday" is a date: Thursday evening is one whole day before Saturday morning, and still not yesterday.
    const isOther = unit === 'day' && calendarDay(time, timeZone) - calendarDay(clock, timeZone) !== value;
    const numeric = isOther ? 'always' : 'auto';
    title ??= dateFormatter(locale, { ...exactFormat, timeZone }).format(time);
    text =
      mode === 'date' || Math.abs(seconds) >= threshold * day
        ? dateFormatter(locale, { ...format, timeZone }).format(time)
        : relativeFormatter(locale, { style: length, numeric }).format(value, unit);
  }

  // The clock and the zone of a server are others than here. React keeps what the server wrote, so put it right.
  React.useLayoutEffect(() => {
    const element = elementRef.current;
    if (!element || isEmpty) return;
    if (element.textContent !== text) element.textContent = text;
    if (title !== undefined) element.title = title;
  }, [isEmpty, text, title]);

  if (isEmpty) {
    return (
      <time title={title} {...props} ref={elementRef} data-slot="relative-time" data-empty="">
        <span aria-hidden="true">–</span>
        <span data-visually-hidden="">{strings.noValue}</span>
      </time>
    );
  }
  return (
    <time
      title={title}
      {...props}
      ref={elementRef}
      dateTime={new Date(time).toISOString()}
      data-slot="relative-time"
      suppressHydrationWarning
    >
      {text}
    </time>
  );
}
