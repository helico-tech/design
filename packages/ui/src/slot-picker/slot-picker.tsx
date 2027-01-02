'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A `fieldset` has a layout of its own. */
/* oxlint-disable jsx-a11y/no-noninteractive-element-interactions -- The group only hears where the focus is. */

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { Button } from '../button/button';
import { Calendar } from '../calendar/calendar';
import { readUnit, writeDay } from '../core/day';
import { useDisabled } from '../core/disabled-context';
import { FieldMessage, FieldValue } from '../core/field-value';
import { useFocusAfterRemoval } from '../core/focus';
import { dateFormatter, fill, numberFormatter, useLocale } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useHydrated } from '../core/use-hydrated';
import { useOwnElement } from '../core/use-own-element';
import { nameOfZone, readWall, toInstant, toWallTime } from '../core/zone';
import { useDesign } from '../design/provider';
import { EmptyState } from '../empty-state/empty-state';
import { Field } from '../field/field';
import { FieldContext, useFieldControl } from '../field/field-context';
import { RadioGroup } from '../radio-group/radio-group';
import { Skeleton } from '../skeleton/skeleton';

export interface Slot {
  /**
   * When it starts, and its value: a moment such as `2026-03-29T07:00:00Z`, which shows in `timeZone`, or `2026-03-29T09:00` on
   * the wall there. Only a moment knows the two hours of the night that the clocks go back.
   */
  start: string;
  /** Somebody else has it. You can also leave such a slot out: one that people have seen stays in its place. */
  taken?: boolean;
}

export interface SlotPickerProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  /** In any order. New ones wait behind a button, so that nothing moves under a finger. */
  slots: readonly Slot[];
  /** The `start` of a slot, as it is in `slots`. */
  value?: string | null;
  defaultValue?: string | null;
  /** It is `null` only after a reset of the form. */
  onValueChange?: (value: string | null) => void;
  /** In minutes. Shows the end of each slot too. */
  duration?: number;
  /** Where the times are. Its name is always there. Leave it out to follow the `DesignProvider`. */
  timeZone?: string;
  /** The first ones are on their way. */
  loading?: boolean;
  /** In place of "No free times". An `EmptyState` with what people can do. */
  empty?: React.ReactNode;
  /** People went to another month: time to ask for its slots. */
  onMonthChange?: (month: string) => void;
  /** `2026-03-29T09:41`. Leave it out to follow the clock. */
  now?: string;
  /** Name in a submitted form. */
  name?: string;
  required?: boolean;
  disabled?: boolean;
}

/** A slot with its place on the wall. */
interface PlacedSlot {
  start: string;
  isTaken: boolean;
  /** `2026-03-29T09:00`. */
  wall: string;
  moment: number;
}

function placeSlots(slots: readonly Slot[], timeZone: string | undefined): PlacedSlot[] {
  const placed = new Map<string, PlacedSlot>();
  for (const { start, taken = false } of slots) {
    const isWall = readWall(start) !== null;
    const wall = isWall ? start.slice(0, 16) : toWallTime(start, timeZone);
    const moment = Date.parse((isWall ? toInstant(start, timeZone) : start) ?? '');
    // What is no time has no place.
    if (wall !== null && !Number.isNaN(moment)) placed.set(start, { start, isTaken: taken, wall, moment });
  }
  return [...placed.values()].toSorted((one, other) => one.moment - other.moment);
}

/**
 * Chooses a free time for an appointment: first the day and then the time. What is taken meanwhile stays in its place and says
 * so. Put it in a `Field`, or give it `aria-label`. For a time without a list of free ones use `DatePicker`.
 */
export function SlotPicker({
  slots,
  value: valueProp,
  defaultValue,
  onValueChange,
  duration,
  timeZone: ownTimeZone,
  loading = false,
  empty,
  onMonthChange,
  now,
  name,
  required,
  disabled: ownDisabled,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ref,
  ...props
}: SlotPickerProps): React.ReactElement {
  const { strings, timeZone: pageTimeZone } = useDesign();
  const locale = useLocale();
  const timeZone = ownTimeZone ?? pageTimeZone;
  const isHydrated = useHydrated();
  const field = useFieldControl('group');
  const disabled = useDisabled(ownDisabled || field?.disabled);
  const [root, setRoot] = useOwnElement(ref);
  const messageId = React.useId();
  const [value, setValue, reset] = useFormValue<string | null>(valueProp, defaultValue, null, onValueChange);

  // A server does not know the zone of the reader, and would show other times.
  const isPlaced = timeZone !== undefined || isHydrated;
  const all = React.useMemo(() => (isPlaced ? placeSlots(slots, timeZone) : []), [slots, timeZone, isPlaced]);
  const free = new Set(all.filter(({ isTaken }) => !isTaken).map(({ start }) => start));
  const dayOf = ({ wall }: PlacedSlot): string => wall.slice(0, 10);

  // The day stays when its last slot is taken, and when an earlier one comes in.
  const [chosen, setChosen] = React.useState<{ day: string | null; zone: string | undefined }>({
    day: null,
    zone: timeZone,
  });
  const setDay = (next: string | null): void => setChosen({ day: next, zone: timeZone });
  // In another zone a slot can be on another day.
  const chosenDay = chosen.zone === timeZone ? chosen.day : null;
  const firstSlot = all.find(({ start }) => start === value) ?? all.find(({ isTaken }) => !isTaken);
  const day = chosenDay ?? (firstSlot ? dayOf(firstSlot) : null);
  if (day !== chosenDay) setDay(day);

  // What people see of this day. Only they change it: with the button for the new ones, or with another day.
  const ofDay = all.filter((slot) => dayOf(slot) === day);
  const [seen, setSeen] = React.useState<{
    day: string | null;
    slots: readonly PlacedSlot[];
    zone: string | undefined;
  }>({
    day: null,
    slots: [],
    zone: timeZone,
  });
  const isSeen = seen.day === day && seen.zone === timeZone && seen.slots.length > 0;
  if (!isSeen && ofDay.length > 0) setSeen({ day, slots: ofDay, zone: timeZone });
  const shown = isSeen ? seen.slots : ofDay;
  const shownStarts = new Set(shown.map(({ start }) => start));
  const fresh = ofDay.filter(({ start, isTaken }) => !isTaken && !shownStarts.has(start));

  // With the ones that are gone: people may still look for them.
  const merged = [...shown, ...fresh].toSorted((one, other) => one.moment - other.moment);

  useFormReset(root, () => {
    reset();
    setDay(null);
  });

  const [said, setSaid] = React.useState('');
  const write = (count: number): string => numberFormatter(locale).format(count);
  const nameOfDay = (text: string, dateStyle: 'full' | 'long'): string => {
    const index = readUnit(text, 'day');
    return index === null ? '' : writeDay(index, locale, { dateStyle });
  };

  const isGone = value !== null && !loading && isPlaced && !free.has(value);
  const message = isGone ? strings.slotGone : '';
  const walls = shown.map(({ wall }) => wall);
  const items = shown.map((slot) => ({
    value: slot.start,
    label: nameOfSlot(slot, {
      locale,
      duration,
      timeZone,
      // 2:30 comes twice in the night that the clocks go back.
      isTwice: walls.filter((wall) => wall === slot.wall).length > 1,
    }),
    disabled: !free.has(slot.start),
    description: free.has(slot.start) ? undefined : strings.slotTaken,
  }));
  const isWaiting = !isPlaced || (loading && shown.length === 0);

  return (
    <FieldValue
      value={value ?? ''}
      name={name}
      required={required ?? field?.required ?? false}
      disabled={disabled}
      obstacle={message}
      focus={() => focusFirst(root)}
    >
      {(group) => (
        <div
          {...props}
          ref={setRoot}
          role="group"
          aria-label={label}
          aria-labelledby={label === undefined ? (labelledBy ?? group.labelledBy) : undefined}
          aria-describedby={
            [describedBy, group.describedBy, message !== '' && messageId].filter(Boolean).join(' ') || undefined
          }
          aria-busy={isWaiting || undefined}
          data-slot="slot-picker"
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
          <FieldContext value={null}>
            {/* Each half is a field of its own, or it would take the label and the errors of the one around it. */}
            <BaseField.Root data-slot="slot-picker-days">
              <Calendar
                aria-label={strings.dateChoose}
                value={day}
                now={now}
                timeZone={timeZone}
                disabled={
                  disabled || ((one) => one !== day && !all.some((slot) => !slot.isTaken && dayOf(slot) === one))
                }
                onMonthChange={onMonthChange}
                onValueChange={(next) => {
                  if (next === null) return;
                  setDay(next);
                  const count = all.filter((slot) => dayOf(slot) === next && !slot.isTaken).length;
                  setSaid(fill(strings.slotsFound, { date: nameOfDay(next, 'long'), count: write(count) }));
                }}
              />
            </BaseField.Root>
            <div data-slot="slot-picker-times">
              {isWaiting ? (
                <Skeleton shape="text" lines={4} />
              ) : shown.length === 0 ? (
                (empty ?? <EmptyState size="sm" title={strings.slotsEmpty} />)
              ) : (
                <>
                  <Field
                    label={nameOfDay(day ?? '', 'full')}
                    description={fill(strings.timeZoneNote, { zone: nameOfZone(timeZone, shown[0]!.moment, locale) })}
                  >
                    <RadioGroup
                      appearance="card"
                      orientation="horizontal"
                      size="sm"
                      items={items}
                      value={value}
                      onValueChange={setValue}
                      disabled={disabled}
                      invalid={isGone && shownStarts.has(value)}
                    />
                  </Field>
                  {fresh.length > 0 ? (
                    <NewSlots
                      label={fill(strings.slotsNew, { count: write(fresh.length) })}
                      disabled={disabled}
                      focusNext={() => radiosIn(root)[merged.indexOf(fresh[0]!)]}
                      onPress={() => setSeen({ day, zone: timeZone, slots: merged })}
                    />
                  ) : null}
                </>
              )}
            </div>
          </FieldContext>
          <FieldMessage id={messageId} text={message} obstacle={message} />
          <output data-visually-hidden="">{said}</output>
        </div>
      )}
    </FieldValue>
  );
}

const radiosIn = (root: HTMLElement | null): HTMLElement[] => [
  ...(root?.querySelectorAll<HTMLElement>('[data-slot="slot-picker-times"] [role="radio"]') ?? []),
];

/** The chosen time, else the first one that is free, else the calendar. */
function focusFirst(root: HTMLElement | null): void {
  const all = radiosIn(root);
  const wanted =
    all.find((radio) => radio.tabIndex === 0 && radio.ariaDisabled !== 'true') ??
    all.find((radio) => radio.ariaDisabled !== 'true') ??
    root?.querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]');
  wanted?.focus();
}

function NewSlots({
  label,
  disabled,
  focusNext,
  onPress,
}: {
  label: string;
  disabled: boolean;
  focusNext: () => HTMLElement | undefined;
  onPress: () => void;
}): React.ReactElement {
  const ref = useFocusAfterRemoval<HTMLButtonElement>(undefined, focusNext);
  return (
    <Button ref={ref} size="sm" variant="ghost" disabled={disabled} onClick={onPress}>
      {label}
    </Button>
  );
}

function nameOfSlot(
  { start, wall, moment }: PlacedSlot,
  {
    locale,
    duration,
    timeZone,
    isTwice,
  }: { locale: Intl.LocalesArgument; duration: number | undefined; timeZone: string | undefined; isTwice: boolean },
): string {
  const time = { hour: '2-digit', minute: '2-digit' } as const;
  // A moment is written by its zone, so that the second 2:30 and the end of a slot over the change are right.
  const isMoment = readWall(start) === null;
  const from = isMoment ? moment : readWall(wall)!;
  const formatter = dateFormatter(locale, {
    ...time,
    timeZone: isMoment ? timeZone : 'UTC',
    ...(isTwice && isMoment ? { timeZoneName: 'shortOffset' } : {}),
  });
  return duration === undefined ? formatter.format(from) : formatter.formatRange(from, from + duration * 60_000);
}
