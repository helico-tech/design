'use client';

import type * as React from 'react';
import type { DateUnit } from '../core/day';
import { type DateFieldCommonProps, DatePartsField, type DisabledDatesProps } from './date-parts-field';

export interface DateFieldProps extends DateFieldCommonProps, DisabledDatesProps {
  /**
   * What people type. The value is `2026-03-29`, `2026-03`, `2026-Q1` or `2026`. With `hour` and `minute` the time comes
   * behind the day, as in `2026-03-29T09:41`.
   */
  granularity?: DateUnit | 'hour' | 'minute';
  /**
   * The first and the last one that is right, written as a value. A date outside of them stays in the field and in the value,
   * the field says what is wrong, and a form does not go out.
   */
  min?: string;
  max?: string;
}

/**
 * A date that people know, such as a birthday, typed in the order of their language. With a calendar beside it use
 * `DatePicker`, and for a time alone `TimeField`. Put it in a `Field`, or give it `aria-label`.
 */
export function DateField({ granularity = 'day', ...props }: DateFieldProps): React.ReactElement {
  return <DatePartsField {...props} slot="date-field" unit={granularity} />;
}
