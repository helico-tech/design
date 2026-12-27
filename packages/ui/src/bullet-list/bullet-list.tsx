'use client';

import type * as React from 'react';
import { numberFormatter, useLocale } from '../core/locale';
import { Icon } from '../icons/icon';
import type { bulletListSpec } from './bullet-list.spec';

export interface BulletListProps extends Omit<React.ComponentProps<'ul'>, 'children' | 'ref'> {
  /** An item may have another `BulletList` in it. */
  items: readonly React.ReactNode[];
  /** `number` when the order matters, `check` for things that are all true or included. */
  marker?: (typeof bulletListSpec.axes.marker)[number];
  /** The first number. */
  start?: number;
  ref?: React.Ref<HTMLElement>;
}

/** Short points under each other in a page. For rows with actions or facts use `Item`, for text of a CMS `Prose`. */
export function BulletList({
  items,
  marker = 'bullet',
  start = 1,
  ref,
  ...props
}: BulletListProps): React.ReactElement {
  const locale = useLocale();
  const isOrdered = marker === 'number';
  const Root = (isOrdered ? 'ol' : 'ul') as 'ul';
  return (
    <Root
      {...props}
      {...(isOrdered ? { start } : {})}
      ref={ref as React.Ref<HTMLUListElement>}
      // Safari drops the role from a list without bullets.
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="list"
      data-slot="bullet-list"
      data-marker={marker}
    >
      {items.map((item, index) => (
        // The points of a text never change their order.
        // oxlint-disable-next-line react/no-array-index-key
        <li key={index} data-slot="bullet-list-item">
          <span data-slot="bullet-list-marker" aria-hidden={isOrdered ? undefined : 'true'}>
            {isOrdered ? `${numberFormatter(locale, { useGrouping: false }).format(start + index)}.` : null}
            {marker === 'check' ? <Icon name="check" /> : null}
          </span>
          <div data-slot="bullet-list-content">{item}</div>
        </li>
      ))}
    </Root>
  );
}
