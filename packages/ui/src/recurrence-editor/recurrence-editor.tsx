'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A `fieldset` has a layout of its own. */
/* oxlint-disable jsx-a11y/no-noninteractive-element-interactions -- The group only hears where the focus is. */

import * as React from 'react';
import { Button } from '../button/button';
import { addMonths, daysInMonth, partsOfDay, readUnit, weekdayOf, weekInfoOf, writeDay, writeUnit } from '../core/day';
import { DisabledContext, useDisabled } from '../core/disabled-context';
import { FieldValue } from '../core/field-value';
import { useFocusAfterRemoval } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { nextDates, readRule, type RecurrenceRule, writeRule } from '../core/recurrence';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { isBefore } from '../core/zone';
import { useOwnElement } from '../core/use-own-element';
import { useWallNow } from '../core/use-wall-now';
import { DatePicker } from '../date-picker/date-picker';
import { useDesign } from '../design/provider';
import type { UiStrings } from '../design/strings';
import { Field } from '../field/field';
import { FieldContext, useFieldControl } from '../field/field-context';
import { NumberField } from '../number-field/number-field';
import { Select } from '../select/select';
import { ToggleGroup } from '../toggle-group/toggle-group';

export interface RecurrenceEditorProps extends Omit<
  React.ComponentProps<'div'>,
  'children' | 'defaultValue' | 'onChange'
> {
  /** The first day: `2026-03-31`, or with a time as `2026-03-31T09:41`. "The fifth Tuesday" comes from it. */
  start: string;
  /** A rule of iCalendar, `FREQ=WEEKLY;BYDAY=TU`. `null` does not repeat. What the editor does not know stays in it. */
  value?: string | null;
  defaultValue?: string | null;
  /** The same rule as a text and as an object. */
  onValueChange?: (value: string | null, rule: RecurrenceRule | null) => void;
  timeZone?: string;
  /** `2026-03-29T09:41`. The next dates are from then on. Leave it out to follow the clock. */
  now?: string;
  /** Name in a submitted form. */
  name?: string;
  disabled?: boolean;
}

type Frequency = RecurrenceRule['freq'];
type Words = Record<Frequency, keyof UiStrings>;
const every: Words = {
  daily: 'repeatDaily',
  weekly: 'repeatWeekly',
  monthly: 'repeatMonthly',
  yearly: 'repeatYearly',
};
const everyFew: Words = { daily: 'repeatDays', weekly: 'repeatWeeks', monthly: 'repeatMonths', yearly: 'repeatYears' };
const units = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year' } as const;
const frequencies = Object.keys(every) as Frequency[];

const nameOfPlace = (place: number, strings: UiStrings): string =>
  [
    strings.placeLast,
    strings.placeFirst,
    strings.placeSecond,
    strings.placeThird,
    strings.placeFourth,
    strings.placeFifth,
  ][Math.max(0, place)] ?? '';

/** "week" beside a 1, and "weeks" beside a 2. */
const nameOfUnits = ({ freq, interval }: RecurrenceRule, locale: Intl.LocalesArgument): string =>
  numberFormatter(locale, { style: 'unit', unit: units[freq], unitDisplay: 'long' })
    .formatToParts(interval)
    .find(({ type }) => type === 'unit')?.value ?? '';

/** 4 January 1970 was a Sunday. */
const nameOfWeekday = (weekday: number, locale: Intl.LocalesArgument, length: 'long' | 'short'): string =>
  writeDay(3 + weekday, locale, { weekday: length });

/** A part that the editor does not know says on which days it is, or when it ends. Then the editor says nothing about that. */
const isDayUnknown = ({ others, weekdays, monthDay, nth }: RecurrenceRule): boolean =>
  weekdays.length === 0 && monthDay === null && nth === null && others.some((part) => /^BY/i.test(part));
const isEndUnknown = ({ others }: RecurrenceRule): boolean => others.some((part) => /^(?:COUNT|UNTIL)=/i.test(part));

type MonthChoice = Pick<RecurrenceRule, 'monthDay' | 'nth'>;
const keyOfChoice = ({ monthDay, nth }: MonthChoice): string =>
  nth ? `${nth.place}/${nth.weekday}` : String(monthDay);

/** The ways to say this day of the month, and the one that the rule has. */
function monthChoices(start: number, rule: RecurrenceRule): MonthChoice[] {
  const { year, month, day } = partsOfDay(start);
  const weekday = weekdayOf(start);
  const choices: MonthChoice[] = [
    { monthDay: day, nth: null },
    { monthDay: null, nth: { place: Math.ceil(day / 7), weekday } },
  ];
  if (day + 7 > daysInMonth(year, month)) choices.push({ monthDay: null, nth: { place: -1, weekday } });
  choices.push({ monthDay: -1, nth: null });
  const own = { monthDay: rule.nth ? null : (rule.monthDay ?? day), nth: rule.nth };
  return choices.some((choice) => keyOfChoice(choice) === keyOfChoice(own)) ? choices : [own, ...choices];
}

/** "Every 2 weeks on Tuesday, until 29 May 2026". */
function sentenceOf(rule: RecurrenceRule, start: number, strings: UiStrings, locale: Intl.LocalesArgument): string {
  const { freq, interval, nth, until, count } = rule;
  const write = (value: number): string => numberFormatter(locale).format(value);
  const { day } = partsOfDay(start);
  let text = interval === 1 ? strings[every[freq]] : fill(strings[everyFew[freq]], { count: write(interval) });
  const isKnown = !isDayUnknown(rule);
  if (isKnown && freq === 'weekly') {
    const days = rule.weekdays.length > 0 ? rule.weekdays : [weekdayOf(start)];
    const { first } = weekInfoOf(locale, rule.weekStart);
    const names = days
      .toSorted((one, other) => ((one - first + 7) % 7) - ((other - first + 7) % 7))
      .map((weekday) => nameOfWeekday(weekday, locale, 'long'));
    const list = new Intl.ListFormat(locale, { type: 'conjunction' }).format(names);
    text = fill(strings.repeatAtDays, { rule: text, days: list });
  } else if (isKnown && freq === 'yearly')
    text = fill(strings.repeatAtDays, { rule: text, days: writeDay(start, locale, { day: 'numeric', month: 'long' }) });
  else if (isKnown && freq === 'monthly') {
    if (nth)
      text = fill(strings.repeatAtPlace, {
        rule: text,
        place: nameOfPlace(nth.place, strings),
        weekday: nameOfWeekday(nth.weekday, locale, 'long'),
      });
    else if (rule.monthDay === -1) text = fill(strings.repeatAtLastDay, { rule: text });
    else text = fill(strings.repeatAtDay, { rule: text, day: write(rule.monthDay ?? day) });
  }
  const last = readUnit(until, 'day');
  if (last !== null)
    return fill(strings.repeatUntil, { rule: text, date: writeDay(last, locale, { dateStyle: 'long' }) });
  return count === null ? text : fill(strings.repeatTimes, { rule: text, count: write(count) });
}

/**
 * How something repeats: every second Tuesday until May. It says the rule as a sentence, with the next three dates. The day
 * and the time of the first one are fields of the app. Put it in a `Field`, or give it `aria-label`.
 */
export function RecurrenceEditor({
  start,
  value: valueProp,
  defaultValue,
  onValueChange,
  timeZone: ownTimeZone,
  now: nowProp,
  name,
  disabled: ownDisabled,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ref,
  ...props
}: RecurrenceEditorProps): React.ReactElement {
  const { strings, timeZone: pageTimeZone } = useDesign();
  const locale = useLocale();
  const timeZone = ownTimeZone ?? pageTimeZone;
  const now = useWallNow(nowProp, timeZone);
  const field = useFieldControl('group');
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const [root, setRoot] = useOwnElement(ref);
  const [value, setValue, reset] = useFormValue<string | null>(valueProp, defaultValue, null, (next) =>
    onValueChange?.(next, readRule(next, timeZone)),
  );
  /** People chose how it ends, and not yet when. */
  const [openEnd, setOpenEnd] = React.useState<'count' | 'until' | null>(null);
  useFormReset(root, () => {
    reset();
    setOpenEnd(null);
  });

  const firstControl = (): HTMLElement | null | undefined => root?.querySelector<HTMLElement>('[role="combobox"]');
  const rule = readRule(value, timeZone);
  const first = readUnit(start.slice(0, 10), 'day');
  const change = (next: RecurrenceRule): void => setValue(writeRule(next, { hasTime: start.includes('T'), timeZone }));

  const setFrequency = (next: Frequency | 'custom' | 'never'): void => {
    if (next === 'custom') return;
    if (next === 'never') {
      setOpenEnd(null);
      setValue(null);
      return;
    }
    change({
      interval: 1,
      until: null,
      count: null,
      others: [],
      ...rule,
      freq: next,
      weekdays: next === 'weekly' && first !== null ? [weekdayOf(first)] : [],
      monthDay: null,
      nth: null,
    });
  };

  const from = now !== undefined && isBefore(start, now, timeZone) ? now : start;
  const dates = rule && nextDates(rule, start, 3, from, timeZone);

  return (
    <FieldValue
      value={value ?? ''}
      name={name}
      required={false}
      disabled={disabled}
      focus={() => firstControl()?.focus()}
    >
      {(group, input) => (
        <div
          {...props}
          ref={setRoot}
          role="group"
          aria-label={label}
          aria-labelledby={label === undefined ? (labelledBy ?? group.labelledBy) : undefined}
          aria-describedby={[describedBy, group.describedBy].filter(Boolean).join(' ') || undefined}
          data-slot="recurrence-editor"
          data-disabled={disabled ? '' : undefined}
          onFocus={(event) => {
            props.onFocus?.(event);
            if (!event.currentTarget.contains(event.relatedTarget)) group.onFocus();
          }}
          onBlur={(event) => {
            props.onBlur?.(event);
            if (!event.currentTarget.contains(event.relatedTarget)) group.onBlur();
          }}
        >
          {input}
          <FieldContext value={null}>
            <DisabledContext value={disabled}>
              <Field label={strings.repeat}>
                <Select
                  value={rule?.freq ?? (value ? 'custom' : 'never')}
                  invalid={group.invalid}
                  onValueChange={setFrequency}
                  items={[
                    { value: 'never', label: strings.repeatNever },
                    ...frequencies.map((freq) => ({ value: freq, label: strings[every[freq]] })),
                    ...(value && !rule ? [{ value: 'custom' as const, label: strings.repeatCustom }] : []),
                  ]}
                />
              </Field>
              {rule && first !== null ? (
                <>
                  <Field label={strings.repeatInterval}>
                    <NumberField
                      min={1}
                      max={999}
                      value={rule.interval}
                      unit={nameOfUnits(rule, locale)}
                      onValueChange={(next) => next !== null && change({ ...rule, interval: Math.round(next) })}
                    />
                  </Field>
                  {rule.freq === 'weekly' && !isDayUnknown(rule) ? (
                    <Field label={strings.repeatOn}>
                      <Weekdays rule={rule} start={first} onChange={(weekdays) => change({ ...rule, weekdays })} />
                    </Field>
                  ) : null}
                  {rule.freq === 'monthly' && !isDayUnknown(rule) ? (
                    <Field label={strings.repeatOn}>
                      <MonthDays rule={rule} start={first} onChange={(choice) => change({ ...rule, ...choice })} />
                    </Field>
                  ) : null}
                  {isEndUnknown(rule) ? null : (
                    <End
                      rule={rule}
                      start={start}
                      now={now}
                      timeZone={timeZone}
                      openEnd={openEnd}
                      setOpenEnd={setOpenEnd}
                      onChange={(end) => change({ ...rule, ...end })}
                    />
                  )}
                  <div aria-live="polite">
                    <div data-slot="recurrence-editor-summary">{sentenceOf(rule, first, strings, locale)}</div>
                    {dates ? (
                      <div data-slot="recurrence-editor-dates">
                        {dates.length === 0
                          ? strings.repeatNoNext
                          : fill(strings.repeatNext, {
                              dates: dates
                                .map((date) =>
                                  writeDay(readUnit(date, 'day')!, locale, {
                                    weekday: 'short',
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  }),
                                )
                                .join(' · '),
                            })}
                      </div>
                    ) : null}
                  </div>
                </>
              ) : null}
              {value && (!rule || rule.others.length > 0) ? (
                <Others
                  text={rule ? rule.others.join(';') : value}
                  instead={firstControl}
                  onRemove={rule ? () => change({ ...rule, others: [] }) : undefined}
                />
              ) : null}
            </DisabledContext>
          </FieldContext>
        </div>
      )}
    </FieldValue>
  );
}

interface PartProps {
  rule: RecurrenceRule;
  /** The number of the first day. */
  start: number;
}

function Weekdays({
  rule,
  start,
  onChange,
}: PartProps & { onChange: (weekdays: number[]) => void }): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const { first } = weekInfoOf(locale);
  const days = rule.weekdays.length > 0 ? rule.weekdays : [weekdayOf(start)];
  const field = useFieldControl('group', undefined, false);
  return (
    <ToggleGroup
      label={strings.repeatOn}
      aria-labelledby={field?.labelId}
      aria-disabled={field?.disabled || undefined}
      multiple
      value={days.map(String)}
      // A week without a day is no rule: the last one stays on.
      onValueChange={(next) => next.length > 0 && onChange(next.map(Number).toSorted((one, other) => one - other))}
      items={Array.from({ length: 7 }, (_, index) => {
        const weekday = (first + index) % 7;
        return {
          value: String(weekday),
          label: nameOfWeekday(weekday, locale, 'long'),
          icon: <span>{nameOfWeekday(weekday, locale, 'short')}</span>,
        };
      })}
    />
  );
}

function MonthDays({
  rule,
  start,
  onChange,
}: PartProps & { onChange: (choice: MonthChoice) => void }): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const choices = monthChoices(start, rule);
  return (
    <Select
      value={keyOfChoice({ monthDay: rule.nth ? null : (rule.monthDay ?? partsOfDay(start).day), nth: rule.nth })}
      onValueChange={(key) => {
        const choice = choices.find((one) => keyOfChoice(one) === key);
        if (choice) onChange(choice);
      }}
      items={choices.map((choice) => ({
        value: keyOfChoice(choice),
        label: choice.nth
          ? fill(strings.repeatPlace, {
              place: nameOfPlace(choice.nth.place, strings),
              weekday: nameOfWeekday(choice.nth.weekday, locale, 'long'),
            })
          : choice.monthDay === -1
            ? strings.repeatLastDay
            : fill(strings.repeatDay, { day: numberFormatter(locale).format(choice.monthDay ?? 1) }),
      }))}
    />
  );
}

type Ending = Pick<RecurrenceRule, 'count' | 'until'>;

interface EndProps {
  rule: RecurrenceRule;
  start: string;
  now: string | undefined;
  timeZone: string | undefined;
  openEnd: 'count' | 'until' | null;
  setOpenEnd: (end: 'count' | 'until' | null) => void;
  onChange: (end: Ending) => void;
}

function End({ rule, start, now, timeZone, openEnd, setOpenEnd, onChange }: EndProps): React.ReactElement {
  const { strings } = useDesign();
  const firstDay = start.slice(0, 10);
  const kind = rule.until === null ? (rule.count === null ? (openEnd ?? 'never') : 'count') : 'until';
  return (
    <>
      <Field label={strings.repeatEnd}>
        <Select
          value={kind}
          onValueChange={(next) => {
            setOpenEnd(next === 'never' ? null : next);
            // Something that is right at once. People then change it.
            const later = writeUnit(addMonths(readUnit(firstDay, 'day')!, 3), 'day');
            onChange({ until: next === 'until' ? later : null, count: next === 'count' ? 10 : null });
          }}
          items={[
            { value: 'never', label: strings.repeatEndNever },
            { value: 'until', label: strings.repeatEndDay },
            { value: 'count', label: strings.repeatEndCount },
          ]}
        />
      </Field>
      {kind === 'until' ? (
        <Field label={strings.repeatEndDay} required>
          <DatePicker
            value={rule.until}
            min={firstDay}
            now={now}
            timeZone={timeZone}
            onValueChange={(until) => {
              setOpenEnd('until');
              onChange({ until, count: null });
            }}
          />
        </Field>
      ) : null}
      {kind === 'count' ? (
        <Field label={strings.repeatEndCount} required>
          <NumberField
            min={1}
            max={999}
            value={rule.count}
            unit={strings.repeatCount}
            onValueChange={(count) => {
              setOpenEnd('count');
              onChange({ count: count === null ? null : Math.round(count), until: null });
            }}
          />
        </Field>
      ) : null}
    </>
  );
}

interface OthersProps {
  text: string;
  onRemove: (() => void) | undefined;
  /** Where the focus goes when the button is gone. */
  instead: () => HTMLElement | null | undefined;
}

function Others({ text, onRemove, instead }: OthersProps): React.ReactElement {
  const { strings } = useDesign();
  const ref = useFocusAfterRemoval<HTMLDivElement>(undefined, instead);
  return (
    <div ref={ref} data-slot="recurrence-editor-others">
      <span>{fill(strings.repeatOthers, { text })}</span>
      {onRemove ? (
        <Button size="sm" variant="ghost" onClick={onRemove}>
          {strings.repeatOthersRemove}
        </Button>
      ) : null}
    </div>
  );
}
