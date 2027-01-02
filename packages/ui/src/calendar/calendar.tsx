'use client';

/* oxlint-disable jsx-a11y/no-noninteractive-element-to-interactive-role -- A table whose days people go through with the arrow keys is a grid. */
/* oxlint-disable jsx-a11y/control-has-associated-label -- A place without a day is empty. */
/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A `fieldset` has a layout of its own, and no ref for a `div`. */

import * as React from 'react';
import { Button } from '../button/button';
import {
  addMonths,
  type DateRange,
  type DateUnit,
  type DisabledDates,
  firstDayOf,
  limitsOf,
  nameOfUnit,
  offIn,
  readUnit,
  spanOf,
  unitOfDay,
  weekdayOf,
  weekInfoOf,
  weekNumberOf,
  writeDay,
  writeUnit,
} from '../core/day';
import { useDisabled } from '../core/disabled-context';
import { FieldMessage } from '../core/field-message/field-message';
import { FieldValue } from '../core/field-value';
import { isFocusLost } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useOwnElement } from '../core/use-own-element';
import { useWallNow } from '../core/use-wall-now';
import { useDesign } from '../design/provider';
import { FieldContext, useFieldControl } from '../field/field-context';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';

export interface CalendarMark {
  /** The day, month, quarter or year. */
  value: string;
  /** What the dot says, such as "2 crossings". People who hear the page hear it after the name of the day. */
  label: string;
}

interface CalendarCommonProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  /** What people choose. The values are `2026-03-29`, `2026-03`, `2026-Q1` or `2026`. */
  granularity?: DateUnit;
  /** The first and the last one that people can choose. `2026` is all of that year. */
  min?: string;
  max?: string;
  /** `true` for all of it, a list, or a function that gets a value. `2026-12` in a list of days is all of December. */
  disabled?: DisabledDates | boolean;
  /** 0 is Sunday and 1 Monday. Leave it out to follow the language of the page. */
  weekStartsOn?: number;
  /**
   * Shows the number of each week. Which week is the first one of a year comes from the browser. Where the browser does not say,
   * it is the rule of ISO 8601 for weeks that start on Monday, and else the week of 1 January.
   */
  weekNumbers?: boolean;
  /** Dots, for example where something is planned. */
  marks?: readonly CalendarMark[];
  /** How many months stand side by side. */
  months?: number;
  /** The first month in view, such as `2026-03`. Without it, the one of the value or of today. */
  month?: string;
  defaultMonth?: string;
  /** People went to another month: time to ask the server for its `marks`. */
  onMonthChange?: (month: string) => void;
  /** `2026-03-29` or `2026-03-29T09:41`. Leave it out to follow the clock. */
  now?: string;
  /** Where today is. Leave it out to follow the `DesignProvider`. */
  timeZone?: string;
  /** Name in a submitted form. Several days go along with a comma between them, and a range as `2026-03-01/2026-03-05`. */
  name?: string;
  required?: boolean;
}

export interface CalendarSingleProps extends CalendarCommonProps {
  mode?: 'single';
  value?: string | null;
  defaultValue?: string | null;
  /** It is `null` only after a reset of the form. */
  onValueChange?: (value: string | null) => void;
}

export interface CalendarMultipleProps extends CalendarCommonProps {
  mode: 'multiple';
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** In the order of time. */
  onValueChange?: (value: string[]) => void;
}

export interface CalendarRangeProps extends CalendarCommonProps {
  mode: 'range';
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /**
   * After the second press, which can also be the first day. Days that are off can lie in between: look at the range when that
   * is wrong. It is `null` only after a reset of the form.
   */
  onValueChange?: (value: DateRange | null) => void;
}

export type CalendarProps = CalendarMultipleProps | CalendarRangeProps | CalendarSingleProps;

/** How many cells stand side by side. */
const columnsOf: Readonly<Record<DateUnit, number>> = { day: 7, month: 3, quarter: 2, year: 3 };
/** How many months a page has. */
const pageOf: Readonly<Record<DateUnit, number>> = { day: 1, month: 12, quarter: 12, year: 144 };
/** Six weeks, so that the calendar has the same height in each month. */
const daysInPage = 42;

const none: readonly never[] = [];
const asList = (value: CalendarProps['value']): readonly string[] | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return none;
  if (typeof value === 'string') return [value];
  if (!('from' in value)) return value;
  const { from, to } = value;
  return [from, to];
};

function monthOf(text: string | undefined): number | undefined {
  const span = text ? spanOf(text) : null;
  return span ? unitOfDay(span.first, 'month') : undefined;
}

/** The start of the page with this month. */
const pageStart = (month: number, unit: DateUnit): number => Math.floor(month / pageOf[unit]) * pageOf[unit];

/** The cells of a page. `null` is a place without a day. */
function cellsOf(page: number, unit: DateUnit, weekStart: number): (number | null)[] {
  const first = unitOfDay(firstDayOf(page, 'month'), unit);
  const end = unitOfDay(firstDayOf(page + pageOf[unit], 'month'), unit);
  const cells = Array.from({ length: end - first }, (_, index) => first + index);
  if (unit !== 'day') return cells;
  const before = (weekdayOf(first) - weekStart + 7) % 7;
  const after = daysInPage - before - cells.length;
  return [...Array.from({ length: before }, () => null), ...cells, ...Array.from({ length: after }, () => null)];
}

const rowsOf = <Cell,>(cells: readonly Cell[], length: number): Cell[][] =>
  Array.from({ length: Math.ceil(cells.length / length) }, (_, row) => cells.slice(row * length, (row + 1) * length));

/**
 * Chooses a day, several days or a range in a month that is always open. Its title leads to the months of a year and to the
 * years. In a form `DatePicker` takes less room and lets people type. It shows no events. Put it in a `Field`, or give it
 * `aria-label`.
 */
export function Calendar({
  mode = 'single',
  value: valueProp,
  defaultValue,
  onValueChange,
  granularity = 'day',
  min,
  max,
  disabled: ownDisabled = false,
  weekStartsOn,
  weekNumbers = false,
  marks = none,
  months: monthCount = 1,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  now: nowProp,
  timeZone: ownTimeZone,
  name,
  required,
  ref,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ...props
}: CalendarProps): React.ReactElement {
  const { direction, strings, timeZone: pageTimeZone } = useDesign();
  const locale = useLocale();
  const now = useWallNow(nowProp, ownTimeZone ?? pageTimeZone);
  const field = useFieldControl('group');
  const disabled = useDisabled(ownDisabled === true || field?.disabled);
  const [root, setRoot] = useOwnElement(ref);
  const messageId = React.useId();

  const [value, setValue, reset] = useFormValue<readonly string[]>(
    asList(valueProp),
    asList(defaultValue),
    none,
    (next) => {
      const [from, to] = next;
      if (mode === 'multiple') (onValueChange as CalendarMultipleProps['onValueChange'])?.([...next]);
      else if (mode === 'single') (onValueChange as CalendarSingleProps['onValueChange'])?.(from ?? null);
      else (onValueChange as CalendarRangeProps['onValueChange'])?.(from && to ? { from, to } : null);
    },
  );

  const limits = { min, max };
  const today = spanOf(now ?? '')?.first;
  const sent = value.join(mode === 'range' ? '/' : ',');
  // The one that people went to, until the value becomes another one.
  const [gone, setGone] = React.useState<{ month: number; sent: string } | null>(null);
  const [firstMonth, lastMonth] = limitsOf(min, max, 'month');
  const within = (month: number): number => Math.min(Math.max(month, firstMonth), lastMonth);
  const nearest = (month: number | undefined): number | undefined => (month === undefined ? undefined : within(month));
  const start =
    monthOf(monthProp) ??
    (gone?.sent === sent ? gone.month : undefined) ??
    nearest(monthOf(value[0])) ??
    gone?.month ??
    nearest(monthOf(defaultMonth) ?? (today === undefined ? undefined : unitOfDay(today, 'month')));

  const [view, setView] = React.useState<DateUnit | null>(null);
  const unit = view ?? granularity;
  const isBase = unit === granularity;
  const count = isBase && granularity === 'day' ? Math.max(1, Math.floor(monthCount)) : 1;
  const first = start === undefined ? undefined : pageStart(start, unit);

  const [pressed, setAnchor] = React.useState<number | null>(null);
  const [pointed, setPointed] = React.useState<number | null>(null);
  const [place, setPlace] = React.useState<number | null>(null);
  /** The day with the focus. `place` can be one that the app has yet to show. */
  const [focused, setFocused] = React.useState<number | null>(null);
  const [said, setSaid] = React.useState('');
  const wantsFocus = React.useRef(false);
  const isOnDay = React.useRef(false);

  useFormReset(root, () => {
    reset();
    setAnchor(null);
    setGone(null);
  });

  const isOffBase = offIn(granularity, {
    ...limits,
    disabled: typeof ownDisabled === 'boolean' ? undefined : ownDisabled,
  });
  // The first day of a range that people cannot choose any more.
  const anchor = pressed === null || isOffBase(pressed) ? null : pressed;
  if (anchor !== pressed) setAnchor(null);
  // A whole month is never off because of the days in it: that would ask the function of the app for each of them.
  const isOff = isBase ? isOffBase : offIn(unit, limits);
  const week = weekInfoOf(locale, weekStartsOn);
  const pages: { page: number | null; cells: (number | null)[] }[] =
    first === undefined
      ? [{ page: null, cells: Array.from({ length: unit === 'day' ? daysInPage : 12 }, () => null) }]
      : Array.from({ length: count }, (_, index) => {
          const page = first + index * pageOf[unit];
          return { page, cells: cellsOf(page, unit, week.first) };
        });
  const shown = pages.flatMap(({ cells }) => cells.filter((cell): cell is number => cell !== null));

  const nameOf = (index: number, length?: 'full' | 'long' | 'medium'): string =>
    nameOfUnit(index, unit, locale, strings.quarterName, length);
  const nameOfPage = (page: number): string => {
    const day = firstDayOf(page, 'month');
    if (unit === 'day') return nameOfUnit(page, 'month', locale, '');
    const year = (one: number): string => writeDay(one, locale, { year: 'numeric' });
    return unit === 'year' ? `${year(day)} – ${year(firstDayOf(page + 132, 'month'))}` : year(day);
  };

  const goTo = (month: number): void => {
    const next = within(month);
    setGone({ month: next, sent });
    if (next === start) return;
    onMonthChange?.(writeUnit(next, 'month'));
    setSaid(nameOfPage(pageStart(next, unit)));
  };

  const chosen = value.flatMap((one) => readUnit(one, granularity) ?? []);
  const [from, to] =
    mode !== 'range'
      ? []
      : anchor === null
        ? chosen
        : [anchor, pointed ?? anchor].toSorted((one, other) => one - other);
  const rangeOf = (index: number): 'end' | 'middle' | 'only' | 'start' | undefined => {
    if (!isBase || from === undefined || to === undefined || index < from || index > to) return undefined;
    if (from === to) return 'only';
    return index === from ? 'start' : index === to ? 'end' : 'middle';
  };
  const isChosen = (index: number): boolean => {
    if (!isBase) return chosen.some((one) => unitOfDay(firstDayOf(one, granularity), unit) === index);
    if (mode !== 'range') return chosen.includes(index);
    return anchor === null ? rangeOf(index) !== undefined : index === anchor;
  };
  const todayCell = today === undefined ? undefined : unitOfDay(today, unit);

  // The one tab stop: where people were, else what is chosen, else today, else the first one that they can choose.
  const isShown = (index: number | null | undefined): index is number => index != null && shown.includes(index);
  const stop =
    [place, focused, shown.find(isChosen), todayCell].find(isShown) ?? shown.find((one) => !isOff(one)) ?? shown[0];

  React.useLayoutEffect(() => {
    // The day with the focus went away with its month: the app or the clock came with another one.
    if (!wantsFocus.current && !(isOnDay.current && isFocusLost())) return;
    wantsFocus.current = false;
    root?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]')?.focus();
  });

  const moveTo = (index: number): void => {
    const [low, high] = limitsOf(min, max, unit);
    const next = Math.min(Math.max(index, low), high);
    wantsFocus.current = true;
    setPlace(next);
    setPointed(next);
    if (isShown(next) || first === undefined) return;
    const page = pageStart(unitOfDay(firstDayOf(next, unit), 'month'), unit);
    goTo(page < first ? page : page - (count - 1) * pageOf[unit]);
  };

  /** From a month back to its days. */
  const comeBack = (index: number): void => {
    wantsFocus.current = true;
    const day = firstDayOf(index, unit);
    const next = unit === 'year' && granularity === 'day' ? 'month' : granularity;
    setView(next === granularity ? null : next);
    // The same month of the other year.
    const month = unitOfDay(day, 'month') + (unit === 'year' && start !== undefined ? ((start % 12) + 12) % 12 : 0);
    setPlace(null);
    setFocused(null);
    goTo(month);
  };

  /** A new value, without another month under the pointer. */
  const stay = (next: readonly string[]): void => {
    if (start !== undefined) setGone({ month: start, sent: next.join(mode === 'range' ? '/' : ',') });
    setValue(next);
  };

  const press = (index: number): void => {
    setPlace(index);
    if (disabled || isOff(index)) return;
    if (!isBase) return comeBack(index);
    const text = writeUnit(index, granularity);
    if (mode === 'single') return stay([text]);
    if (mode === 'multiple')
      return stay(value.includes(text) ? value.filter((one) => one !== text) : [...value, text].toSorted());
    if (anchor === null) {
      setAnchor(index);
      setPointed(index);
      return;
    }
    setAnchor(null);
    stay([anchor, index].toSorted((one, other) => one - other).map((one) => writeUnit(one, granularity)));
  };
  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === 'Escape' && (anchor !== null || !isBase)) {
      // Only the nearest thing: a calendar in a popup stays open.
      event.stopPropagation();
      event.preventDefault();
      wantsFocus.current = true;
      if (anchor === null) setView(null);
      else setAnchor(null);
      return;
    }
    if (stop === undefined || !(event.target as Element).closest('[data-slot="calendar-day"]')) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const columns = columnsOf[unit];
    const column = unit === 'day' ? (weekdayOf(stop) - week.first + 7) % 7 : (stop - (shown[0] ?? 0)) % columns;
    const ahead = direction === 'rtl' ? -1 : 1;
    const byPage = (step: number): number => {
      const months = event.shiftKey && unit === 'day' ? 12 : pageOf[unit];
      return unitOfDay(addMonths(firstDayOf(stop, unit), step * months), unit);
    };
    const target = {
      ArrowLeft: () => stop - ahead,
      ArrowRight: () => stop + ahead,
      ArrowUp: () => stop - columns,
      ArrowDown: () => stop + columns,
      Home: () => stop - column,
      End: () => stop - column + columns - 1,
      PageUp: () => byPage(-1),
      PageDown: () => byPage(1),
    }[event.key as 'End']?.();
    if (target === undefined) return;
    event.preventDefault();
    moveTo(target);
  };

  const words = new Map<string, string[]>();
  for (const { value: day, label: text } of marks) words.set(day, [...(words.get(day) ?? []), text]);

  const drawCell = (index: number | null, key: number): React.ReactElement => {
    if (index === null) return <td key={`empty-${key}`} data-slot="calendar-cell" />;
    const range = rangeOf(index);
    const off = disabled || isOff(index);
    const marked = isBase ? words.get(writeUnit(index, unit)) : undefined;
    const isToday = index === todayCell;
    const isSelected = isChosen(index);
    return (
      <td key={index} aria-selected={isBase ? isSelected : undefined} data-slot="calendar-cell" data-range={range}>
        <button
          type="button"
          tabIndex={index === stop ? 0 : -1}
          aria-disabled={off || undefined}
          aria-current={isToday ? 'date' : undefined}
          aria-label={[
            nameOf(index, 'full'),
            isToday && strings.calendarToday,
            (range === 'start' || range === 'only') && strings.calendarFirst,
            (range === 'end' || range === 'only') && anchor === null && strings.calendarLast,
            ...(marked ?? []),
          ]
            .filter(Boolean)
            .join(', ')}
          data-slot="calendar-day"
          data-selected={isSelected ? '' : undefined}
          data-today={isToday ? '' : undefined}
          data-disabled={off ? '' : undefined}
          onClick={() => press(index)}
          onFocus={() => setFocused(index)}
          onPointerEnter={() => anchor !== null && setPointed(index)}
        >
          {unit === 'day'
            ? writeDay(index, locale, { day: 'numeric' }).replace(/[日일]$/, '')
            : unit === 'month'
              ? writeDay(firstDayOf(index, unit), locale, { month: 'short' })
              : nameOf(index)}
          {marked ? <span data-slot="calendar-mark" aria-hidden="true" /> : null}
        </button>
      </td>
    );
  };

  const arrow = (step: -1 | 1): React.ReactElement => {
    const target = first === undefined ? undefined : first + step * pageOf[unit];
    const last = first === undefined ? undefined : first + (count - 1) * pageOf[unit];
    const isEnd =
      first === undefined || last === undefined || (step < 0 ? first <= firstMonth : last + pageOf[unit] > lastMonth);
    return (
      <IconButton
        size="sm"
        label={fill(step < 0 ? strings.calendarPrevious : strings.calendarNext, {
          name: target === undefined ? '' : nameOfPage(target),
        })}
        icon={<Icon name={step < 0 ? 'back' : 'forward'} />}
        tooltip={false}
        disabled={disabled || isEnd}
        focusableWhenDisabled
        onClick={() => start !== undefined && goTo(start + step * pageOf[unit])}
      />
    );
  };
  // A day that does not exist, or a range that ends before it starts.
  const isImpossible = chosen.length < value.length || (mode === 'range' && (chosen[0] ?? 0) > (chosen[1] ?? 0));
  const obstacle = isImpossible ? strings.dateWrong : '';
  const wider: DateUnit | null = unit === 'day' ? 'month' : unit === 'year' ? null : 'year';

  return (
    <FieldValue
      value={isImpossible ? '' : sent}
      name={name}
      required={required ?? field?.required ?? false}
      disabled={disabled}
      obstacle={obstacle}
      focus={() => root?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]')?.focus()}
    >
      {(group, input) => (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- It hears the keys of its days.
        <div
          {...props}
          ref={setRoot}
          role="group"
          aria-label={label}
          aria-labelledby={label === undefined ? (labelledBy ?? group.labelledBy) : undefined}
          aria-describedby={
            [describedBy, group.describedBy, isImpossible && messageId].filter(Boolean).join(' ') || undefined
          }
          data-slot="calendar"
          data-disabled={disabled ? '' : undefined}
          onKeyDown={(event) => {
            props.onKeyDown?.(event);
            if (!event.defaultPrevented) onKeyDown(event);
          }}
          onFocus={(event) => {
            props.onFocus?.(event);
            isOnDay.current = event.target.dataset['slot'] === 'calendar-day';
            if (!event.currentTarget.contains(event.relatedTarget)) group.onFocus();
          }}
          onBlur={(event) => {
            props.onBlur?.(event);
            // When people go to another window, the day keeps the focus.
            if (document.activeElement !== event.target) isOnDay.current = false;
            if (event.currentTarget.contains(event.relatedTarget)) return;
            setFocused(null);
            group.onBlur();
          }}
          onPointerLeave={(event) => {
            props.onPointerLeave?.(event);
            setPointed(anchor);
          }}
        >
          {input}
          {/* The buttons of a calendar are not the control of the field around it. */}
          <FieldContext value={null}>
            {pages.map(({ page, cells }, index) => {
              const title = page === null ? '' : nameOfPage(page);
              return (
                // oxlint-disable-next-line react/no-array-index-key -- The button that turns the page keeps the focus.
                <div key={index} data-slot="calendar-month">
                  <div data-slot="calendar-header">
                    {index === 0 ? arrow(-1) : <span />}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={disabled || wider === null || page === null}
                      focusableWhenDisabled
                      aria-label={wider && title ? fill(strings.calendarWider, { name: title }) : undefined}
                      onClick={() => {
                        if (!wider || page === null) return;
                        setView(wider);
                        setPlace(null);
                        setFocused(null);
                        setGone({ month: page, sent });
                      }}
                    >
                      {title}
                    </Button>
                    {index === pages.length - 1 ? arrow(1) : <span />}
                  </div>
                  <table
                    role="grid"
                    aria-label={title || undefined}
                    aria-multiselectable={mode !== 'single' || undefined}
                    data-slot="calendar-grid"
                    data-unit={unit}
                  >
                    {unit === 'day' ? (
                      <thead>
                        <tr>
                          {weekNumbers ? <td data-slot="calendar-week" /> : null}
                          {Array.from({ length: 7 }, (_, weekday) => {
                            // 4 January 1970 was a Sunday.
                            const day = 3 + week.first + weekday;
                            return (
                              <th
                                key={day}
                                scope="col"
                                data-slot="calendar-weekday"
                                aria-label={writeDay(day, locale, { weekday: 'long' })}
                              >
                                {writeDay(day, locale, { weekday: 'short' })}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                    ) : null}
                    <tbody>
                      {rowsOf(cells, columnsOf[unit]).map((row, rowIndex) => {
                        const day = row.find((cell) => cell !== null);
                        const number =
                          day === undefined || day === null
                            ? undefined
                            : weekNumberOf(day - ((weekdayOf(day) - week.first + 7) % 7), week);
                        return (
                          // oxlint-disable-next-line react/no-array-index-key -- A row is its place.
                          <tr key={rowIndex}>
                            {weekNumbers && unit === 'day' ? (
                              <th
                                scope="row"
                                data-slot="calendar-week"
                                aria-label={
                                  number === undefined
                                    ? undefined
                                    : fill(strings.calendarWeek, { number: numberFormatter(locale).format(number) })
                                }
                              >
                                {number === undefined ? null : numberFormatter(locale).format(number)}
                              </th>
                            ) : null}
                            {row.map((cell, column) => drawCell(cell, column))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </FieldContext>
          {isImpossible ? <FieldMessage id={messageId} text={obstacle} obstacle={obstacle} /> : null}
          <output data-visually-hidden="">{said}</output>
        </div>
      )}
    </FieldValue>
  );
}
