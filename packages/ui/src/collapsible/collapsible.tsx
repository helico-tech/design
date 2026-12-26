'use client';

import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible';
import type * as React from 'react';
import { hasContent } from '../core/has-content';
import { Icon } from '../icons/icon';

interface CollapsibleHeaderProps {
  /** `Trigger` of the collapsible or the accordion of Base UI. */
  Trigger: React.ElementType;
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
}

/** The row that people press, the same in a `Collapsible` and an `Accordion`. Actions stand beside the button. */
export function CollapsibleHeader({
  Trigger,
  title,
  meta,
  actions,
  level,
}: CollapsibleHeaderProps): React.ReactElement {
  const trigger = (
    <Trigger data-slot="collapsible-trigger">
      <span data-slot="collapsible-icon">
        <Icon name="disclosure" />
      </span>
      <span data-slot="collapsible-title">{title}</span>
      {hasContent(meta) ? <span data-slot="collapsible-meta">{meta}</span> : null}
    </Trigger>
  );
  const Header = level ? (`h${level}` as const) : 'div';
  // Not in the heading, or its name would be that of the buttons too.
  return (
    <div data-slot="collapsible-header">
      <Header>{trigger}</Header>
      {hasContent(actions) ? <div data-slot="collapsible-actions">{actions}</div> : null}
    </div>
  );
}

/**
 * The browser finds words in a closed panel and opens it. The panel changes its height, so it can have no padding of its
 * own: that is on the content.
 */
export function CollapsiblePanel({
  Panel,
  children,
}: {
  Panel: React.ElementType;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <Panel hiddenUntilFound data-slot="collapsible-panel">
      <div data-slot="collapsible-content">{children}</div>
    </Panel>
  );
}

export interface CollapsibleProps extends Omit<
  React.ComponentProps<typeof BaseCollapsible.Root>,
  'onOpenChange' | 'render' | 'title'
> {
  title: React.ReactNode;
  /** A short fact at the end of the title, such as a count or the unit of what is in it. */
  meta?: React.ReactNode;
  /** `IconButton`s for this part. They work also while it is closed. */
  actions?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Makes the title a heading of this level. */
  level?: 2 | 3 | 4 | 5 | 6;
  children: React.ReactNode;
}

/** A title that shows or hides what is below it. For several that belong together use `Accordion`. */
export function Collapsible({
  title,
  meta,
  actions,
  onOpenChange,
  level,
  children,
  ...props
}: CollapsibleProps): React.ReactElement {
  return (
    <BaseCollapsible.Root {...props} onOpenChange={(open) => onOpenChange?.(open)} data-slot="collapsible">
      <CollapsibleHeader Trigger={BaseCollapsible.Trigger} title={title} meta={meta} actions={actions} level={level} />
      <CollapsiblePanel Panel={BaseCollapsible.Panel}>{children}</CollapsiblePanel>
    </BaseCollapsible.Root>
  );
}
