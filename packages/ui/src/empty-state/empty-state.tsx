'use client';

import type * as React from 'react';
import { Button } from '../button/button';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { useDesign } from '../design/provider';
import type { IconName } from '../icons/icon-names';
import { Icon } from '../icons/icon';
import type { emptyStateSpec } from './empty-state.spec';

type Kind = (typeof emptyStateSpec.attributes.kind)[number];

const icons: Record<Kind, IconName> = {
  empty: 'empty',
  error: 'danger',
  'no-access': 'noAccess',
  'no-results': 'search',
};

export interface EmptyStateProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** Why there is nothing: not yet, not found, something failed, or not for this person. */
  kind?: Kind;
  /** In place of the glyph of its `kind`. `null` for none, where there is little room. */
  icon?: React.ReactNode;
  title: React.ReactNode;
  /** What people can do about it. */
  children?: React.ReactNode;
  /** `Button`s, the main one first. */
  actions?: React.ReactNode;
  /** Adds a button "Try again" in front of the actions. */
  onRetry?: () => void;
  /** Makes the title a heading of this level. Leave it out in a table or a small pane. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** `sm` in a table or a pane, `lg` for a whole page. */
  size?: (typeof emptyStateSpec.axes.size)[number];
}

/** In place of content that is not there: says why, and what to do. While it may still come use `Skeleton`. */
export function EmptyState({
  kind = 'empty',
  icon,
  title,
  children,
  actions,
  onRetry,
  level,
  size = 'md',
  ref,
  ...props
}: EmptyStateProps): React.ReactElement {
  const { strings } = useDesign();
  // Its buttons often bring back what was missing, and then it is gone itself.
  const root = useFocusAfterRemoval(ref);
  const Title = level ? (`h${level}` as const) : 'div';
  return (
    // People must hear that something failed, also when they look elsewhere.
    <div
      role={kind === 'error' ? 'alert' : undefined}
      {...props}
      ref={root}
      data-slot="empty-state"
      data-kind={kind}
      data-size={size}
    >
      {icon === null ? null : (
        <span data-slot="empty-state-icon" aria-hidden="true">
          {icon ?? <Icon name={icons[kind]} />}
        </span>
      )}
      <Title data-slot="empty-state-title">{title}</Title>
      {hasContent(children) ? <div data-slot="empty-state-description">{children}</div> : null}
      {hasContent(actions) || onRetry ? (
        <div data-slot="empty-state-actions">
          {onRetry ? <Button onClick={() => onRetry()}>{strings.retry}</Button> : null}
          {actions}
        </div>
      ) : null}
    </div>
  );
}
