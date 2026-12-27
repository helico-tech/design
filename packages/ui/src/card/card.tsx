'use client';

import * as React from 'react';
import { hasContent } from '../core/has-content';
import type { cardSpec } from './card.spec';

type Axes = typeof cardSpec.axes;

export interface CardProps extends Omit<React.ComponentProps<'div'>, 'onClick' | 'title'> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** At the end of the title: a count, a menu or a small button. */
  actions?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** Fills the top of the card up to its edges: an `Image` with `flush`. The title stays the first thing that people hear. */
  media?: React.ReactNode;
  /** `plain` on a page, `raised` for a thing that people move or open, `sunken` for something beside the main thing. */
  variant?: Axes['variant'][number];
  /** `none` lets a `Table` or a picture go to the edges. The title and the footer keep their room. */
  padding?: Axes['padding'][number];
  /** The place of the title among the headings of the page. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** Makes the whole card a link. Its name is the title, so it needs one. Other controls in it keep working. */
  href?: string;
  /** Makes the whole card a button, which needs a `title` too. With `href` it runs before the link. */
  onClick?: (event: React.MouseEvent) => void;
  /** The one that is open or chosen. */
  selected?: boolean;
}

/** A frame around one subject. For fields use `FormSection`, for rows of the same kind `ItemGroup` or `Table`. */
export function Card({
  title,
  description,
  actions,
  children,
  footer,
  media,
  variant = 'plain',
  padding = 'md',
  level = 2,
  href,
  onClick,
  selected = false,
  ...props
}: CardProps): React.ReactElement {
  const titleId = React.useId();
  const Title = `h${level}` as const;
  const hasTitle = hasContent(title);
  const pressable = hasTitle && (href !== undefined || onClick !== undefined);
  const current = selected || undefined;
  let name = title;
  if (pressable && href !== undefined) {
    name = (
      <a href={href} onClick={onClick} aria-current={current} data-slot="card-link">
        {title}
      </a>
    );
  } else if (pressable) {
    name = (
      <button type="button" onClick={onClick} aria-current={current} data-slot="card-link">
        {title}
      </button>
    );
  }
  return (
    <div
      {...(hasTitle ? { role: 'group', 'aria-labelledby': props['aria-label'] ? undefined : titleId } : {})}
      // Else the link says it.
      aria-current={pressable ? undefined : current}
      {...props}
      data-slot="card"
      data-variant={variant}
      data-padding={padding}
      data-pressable={pressable ? '' : undefined}
      data-selected={selected ? '' : undefined}
    >
      {hasTitle || hasContent(description) || hasContent(actions) ? (
        <div data-slot="card-header">
          {hasTitle ? (
            <Title id={titleId} data-slot="card-title">
              {name}
            </Title>
          ) : null}
          {hasContent(description) ? <div data-slot="card-description">{description}</div> : null}
          {hasContent(actions) ? <div data-slot="card-actions">{actions}</div> : null}
        </div>
      ) : null}
      {hasContent(children) ? <div data-slot="card-body">{children}</div> : null}
      {hasContent(footer) ? <div data-slot="card-footer">{footer}</div> : null}
      {hasContent(media) ? <div data-slot="card-media">{media}</div> : null}
    </div>
  );
}
