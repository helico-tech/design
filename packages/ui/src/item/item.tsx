'use client';

import * as React from 'react';
import type { itemSpec } from './item.spec';

type Axes = typeof itemSpec.axes;

export interface ItemGroupProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** A heading above the rows. Without one, give `aria-label`. */
  title?: string;
  /** `Item`s. */
  children: React.ReactNode;
  variant?: Axes['variant'][number];
  size?: Axes['size'][number];
}

const ItemLookContext = React.createContext<{ variant: Axes['variant'][number]; size: Axes['size'][number] }>({
  variant: 'plain',
  size: 'md',
});

/** Rows about the same kind of thing, with an optional heading. Also as `children` of an `Item`, one level deeper. */
export function ItemGroup({
  title,
  children,
  variant,
  size,
  'aria-label': label,
  ...props
}: ItemGroupProps): React.ReactElement {
  const titleId = React.useId();
  const inherited = React.useContext(ItemLookContext);
  const look = { variant: variant ?? inherited.variant, size: size ?? inherited.size };
  return (
    <div {...props} data-slot="item-group" data-variant={look.variant} data-size={look.size}>
      {title ? (
        <h2 id={titleId} data-slot="item-group-title">
          {title}
        </h2>
      ) : null}
      {/* Safari forgets that a list without bullets is a list. */}
      <ul role="list" data-slot="item-group-list" aria-labelledby={title ? titleId : undefined} aria-label={label}>
        <ItemLookContext value={look}>{children}</ItemLookContext>
      </ul>
    </div>
  );
}

export interface ItemProps extends Omit<React.ComponentProps<'li'>, 'onClick' | 'title'> {
  /** An icon, a picture or a `Checkbox`. */
  media?: React.ReactNode;
  /** Words, or a field with the look `plain` that people edit in place. */
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Short facts at the end, such as a date. */
  meta?: React.ReactNode;
  /** `IconButton`s for this row. */
  actions?: React.ReactNode;
  /** Makes the whole row a link. The other controls in it keep working. */
  href?: string;
  /** Makes the whole row a button. */
  onClick?: (event: React.MouseEvent) => void;
  /** The one that is open or chosen. */
  selected?: boolean;
  /** For a row with `href` or `onClick`. Another row does nothing, so it cannot be off. */
  disabled?: boolean;
  /** An `ItemGroup` with the rows below this one. */
  children?: React.ReactNode;
}

/** One row: picture, title, text, facts and actions. Put it in an `ItemGroup`. */
export function Item({
  media,
  title,
  description,
  meta,
  actions,
  href,
  onClick,
  selected = false,
  disabled: ownDisabled = false,
  children,
  ...props
}: ItemProps): React.ReactElement {
  const { variant, size } = React.useContext(ItemLookContext);
  const disabled = ownDisabled && (href !== undefined || onClick !== undefined);
  const link =
    href !== undefined ? (
      // A link without an address goes nowhere, and the role still says what it is.
      <a
        {...(disabled ? { role: 'link', 'aria-disabled': true } : { href, onClick })}
        aria-current={selected || undefined}
        data-slot="item-link"
      >
        {title}
      </a>
    ) : onClick ? (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-current={selected || undefined}
        data-slot="item-link"
      >
        {title}
      </button>
    ) : (
      title
    );
  return (
    <li
      {...props}
      data-slot="item"
      data-variant={variant}
      data-size={size}
      // For the line of the row after it. With `:has()` a design makes Chromium look at every row below it: 0.1 s in a
      // list of 200. Not when it has items in it, because then the first of those comes after it.
      data-row-selected={selected && !children ? '' : undefined}
    >
      <div data-slot="item-row" data-selected={selected ? '' : undefined} data-disabled={disabled ? '' : undefined}>
        {media ? <div data-slot="item-media">{media}</div> : null}
        <div data-slot="item-content">
          <div data-slot="item-title">{link}</div>
          {description ? <div data-slot="item-description">{description}</div> : null}
        </div>
        {meta ? <div data-slot="item-meta">{meta}</div> : null}
        {actions ? <div data-slot="item-actions">{actions}</div> : null}
      </div>
      {children ? <div data-slot="item-children">{children}</div> : null}
    </li>
  );
}
