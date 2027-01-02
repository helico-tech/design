'use client';

import * as React from 'react';
import { useLocale } from '../core/locale';
import { type DateFieldCommonProps, DatePartsContext, DatePartsField } from '../date-field/date-parts-field';
import { nameOfText } from '../date-field/use-date-parts';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Menu, MenuRadioGroup, MenuRadioItem } from '../menu/menu';

export interface TimeFieldProps extends DateFieldCommonProps {
  /** The first and the last time that is right, such as `08:00`. */
  min?: string;
  max?: string;
  /** Minutes between two times of the arrow keys and of the list. Both start at `min`. People can type every minute. */
  step?: number;
  /**
   * Adds a button with a list of times. `true` has one for each `step` from `min` to `max`, and without a `step` for each half
   * hour. People can still type another time.
   */
  options?: readonly string[] | boolean;
  /** The day that the time is on, as `2026-03-29`. Then the field knows the hour that the clocks skip there. */
  date?: string;
}

const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** The times from `min` to `max`. A step that is wrong gives no endless list. */
function timesOf(min = '00:00', max = '23:59', step = 30): string[] {
  const [first, last] = [minutesOf(min), minutesOf(max)];
  const size = step >= 1 ? step : 30;
  return Array.from({ length: Math.max(0, Math.floor((last - first) / size) + 1) }, (_, index) => {
    const time = first + index * size;
    return `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')}`;
  });
}

/**
 * A time that people type, with 12 or 24 hours as in their language. The value is always `09:41`. For a day with a time use
 * `DateField` or `DatePicker`, for a period `TimeRangePicker`. Put it in a `Field`, or give it `aria-label`.
 */
export function TimeField({ options = false, ...props }: TimeFieldProps): React.ReactElement {
  const times = options === true ? timesOf(props.min, props.max, props.step) : options || [];
  return (
    <DatePartsField
      {...props}
      slot="time-field"
      unit="time"
      end={times.length === 0 ? undefined : <Times times={times} />}
    />
  );
}

function Times({ times }: { times: readonly string[] }): React.ReactElement | null {
  const parts = React.useContext(DatePartsContext);
  const { strings } = useDesign();
  const locale = useLocale();
  if (!parts) return null;
  const { state, isBlocked } = parts;
  return (
    <Menu
      align="end"
      trigger={
        <IconButton label={strings.timeChoose} icon={<Icon name="clock" />} tooltip={false} disabled={isBlocked} />
      }
    >
      <MenuRadioGroup aria-label={strings.timeChoose} value={state.value ?? ''} onValueChange={state.choose}>
        {times.map((time) => (
          <MenuRadioItem key={time} value={time}>
            {nameOfText(time, 'time', locale, '')}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    </Menu>
  );
}
