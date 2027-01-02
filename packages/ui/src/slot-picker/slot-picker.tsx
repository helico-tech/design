'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- A `fieldset` has a layout of its own. */
/* oxlint-disable jsx-a11y/no-noninteractive-element-interactions -- The group only hears where the focus is. */

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { Button } from '../button/button';
import { Calendar } from '../calendar/calendar';
import { readUnit, writeDay } from '../core/day';
import { useDisabled } from '../core/disabled-context';
import { FieldMessage } from '../core/field-message/field-message';
import { FieldValue } from '../core/field-value';
import { useFocusAfterRemoval } from '../core/focus';
import { dateFormatter, fill, numberFormatter, useLocale } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useHydrated } from '../core/use-hydrated';
import { useOwnElement } from '../core/use-own-element';
import { hasOffset, momentOfText, momentsOf, nameOfZone, wallClock, writeWall } from '../core/zone';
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
  /**
   * Somebody else has it. You can also leave such a slot out: one that people have seen stays in its place. But for the one
   * that they chose only this counts, because a list can be about another month.
   */
  taken?: boolean;
}

export interface SlotPickerProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  /** In any order. New ones wait behind a button, so that nothing moves under a finger. */
  slots: readonly Slot[];
  /** The `start` of a slot, as it is in `slots`. One that is not in `slots` stays, and the picker says it in words. */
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
    const moment = momentOfText(start, timeZone);
    // What is no time has no place.
    if (moment === null) continue;
    const wall = hasOffset(start) ? writeWall(wallClock(moment, timeZone)) : start.slice(0, 16);
    placed.set(start, { start, isTaken: taken, wall, moment });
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
  /** The month that people went to. */
  const [viewed, setViewed] = React.useState<string | null>(null);
  const setDay = (next: string | null): void => {
    setChosen({ day: next, zone: timeZone });
    setViewed(next && next.slice(0, 7));
  };
  const listed = all.find(({ start }) => start === value);

  // Once the app says that it is taken, it is, also when the next list leaves it out.
  const [taken, setTaken] = React.useState<string | null>(null);
  const isGone = value !== null && (listed ? listed.isTaken : taken === value);
  if (isGone && taken !== value) setTaken(value);
  if (taken !== null && taken === value && !isGone) setTaken(null);

  // The app chose another one: then people see its day.
  const [followed, setFollowed] = React.useState(value);
  if (value !== followed && (listed || value === null)) {
    setFollowed(value);
    if (listed && chosen.day !== null && dayOf(listed) !== chosen.day) setDay(dayOf(listed));
  }

  // The list is about another month now, and says nothing about the day that people looked at.
  const isLeft =
    viewed !== null &&
    chosen.day !== null &&
    viewed !== chosen.day.slice(0, 7) &&
    !all.some((slot) => dayOf(slot) === chosen.day);
  // In another zone a slot can be on another day.
  const chosenDay = chosen.zone === timeZone && !isLeft ? chosen.day : null;
  const firstSlot = listed ?? all.find(({ isTaken }) => !isTaken);
  const day = chosenDay ?? (firstSlot ? dayOf(firstSlot) : null);
  if (day !== chosenDay || (isLeft && day === null)) setDay(day);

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

  const isFree = (start: string): boolean => free.has(start) || (start === value && !isGone);
  const [own] = value !== null && isPlaced ? placeSlots([{ start: value }], timeZone) : [];
  const isImpossible = value !== null && isPlaced && !own;
  const message = isGone ? strings.slotGone : isImpossible ? strings.dateWrong : '';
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
    disabled: !isFree(slot.start),
    description: isFree(slot.start) ? undefined : strings.slotTaken,
  }));
  const isWaiting = !isPlaced || (loading && shown.length === 0);

  return (
    <FieldValue
      value={isImpossible ? '' : (value ?? '')}
      name={name}
      required={required ?? field?.required ?? false}
      disabled={disabled}
      obstacle={message}
      focus={() => focusFirst(root)}
    >
      {(group, input) => (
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
          {input}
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
                onMonthChange={(month) => {
                  setViewed(month);
                  onMonthChange?.(month);
                }}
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
                      invalid={group.invalid || (isGone && shownStarts.has(value))}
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
              {own && !shownStarts.has(own.start) ? (
                <div data-slot="slot-picker-chosen">
                  {fill(strings.slotChosen, {
                    time: `${nameOfDay(dayOf(own), 'full')}, ${nameOfSlot(own, {
                      locale,
                      duration,
                      timeZone,
                      isTwice: hasOffset(own.start) && momentsOf(wallClock(own.moment, timeZone), timeZone).length > 1,
                    })}`,
                  })}
                </div>
              ) : null}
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
  { start, moment }: PlacedSlot,
  {
    locale,
    duration,
    timeZone,
    isTwice,
  }: { locale: Intl.LocalesArgument; duration: number | undefined; timeZone: string | undefined; isTwice: boolean },
): string {
  const end = moment + (duration ?? 0) * 60_000;
  const offsetAt = (time: number): number => wallClock(time, timeZone) - time;
  // Over the night that the clocks go back 2:45 is before 2:15.
  const isOver = offsetAt(end) !== offsetAt(moment);
  const formatter = dateFormatter(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
    ...((isTwice && hasOffset(start)) || isOver ? { timeZoneName: 'shortOffset' } : {}),
  });
  if (duration === undefined) return formatter.format(moment);
  return isOver ? `${formatter.format(moment)} – ${formatter.format(end)}` : formatter.formatRange(moment, end);
}
