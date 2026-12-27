'use client';

import type * as React from 'react';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { numberFormatter, useLocale } from '../core/locale';
import { toneSigns } from '../core/status';
import { FormattedNumber } from '../formatted-number/formatted-number';
import { Icon } from '../icons/icon';
import type { badgeSpec } from './badge.spec';

type Axes = typeof badgeSpec.axes;

export interface BadgeProps extends React.ComponentProps<'span'> {
  /** One or two words, or a number. A number is written in the language of the page. */
  children: React.ReactNode;
  /**
   * `tint` for a status, `outline` for a kind, `solid` when it must be seen first, `dot` in a row with many, `count` for a
   * number of things.
   */
  appearance?: Axes['appearance'][number];
  /** In `dot` and `count` it is only a colour, so there the words or the `label` must say it too. */
  tone?: Axes['tone'][number];
  /** A tone brings its own glyph. Give another one, or `null` for none when the words say it all. */
  icon?: React.ReactNode;
  /** The largest number that shows: with 99, a hundred is "99+". */
  max?: number;
  /** What it means, for people who hear the page: "35 minutes late" for `+35`. */
  label?: string;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
}

/** A short status or a count of something else. People cannot press it: for a value that they add or remove use `Tag`. */
export function Badge({
  children,
  appearance = 'tint',
  tone = 'neutral',
  icon,
  max,
  label,
  size,
  ...props
}: BadgeProps): React.ReactElement {
  const locale = useLocale();
  const choiceSize = useChoiceSize(size);
  const hasSign = tone !== 'neutral' && appearance !== 'dot' && appearance !== 'count';
  const sign = icon === undefined && hasSign ? <Icon name={toneSigns[tone].icon} /> : icon;
  let words = children;
  if (typeof children === 'number') {
    const writer = numberFormatter(locale);
    words = max !== undefined && children > max ? `${writer.format(max)}+` : writer.format(children);
    if (Number.isNaN(children)) words = <FormattedNumber value={null} />;
  }
  return (
    <span {...props} data-slot="badge" data-appearance={appearance} data-tone={tone} data-size={choiceSize}>
      {appearance === 'dot' ? <span data-slot="badge-dot" /> : null}
      {sign ? (
        <span data-slot="badge-icon" aria-hidden="true">
          {sign}
        </span>
      ) : null}
      <span data-slot="badge-label" aria-hidden={label ? true : undefined}>
        {words}
      </span>
      {label ? <span data-visually-hidden="">{label}</span> : null}
    </span>
  );
}
