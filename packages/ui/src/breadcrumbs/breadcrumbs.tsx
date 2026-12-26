'use client';

import type * as React from 'react';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';

export interface Breadcrumb {
  label: string;
  href?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}

export interface BreadcrumbsProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  /** From the top level to the current page. The last one is the current page and is not a link. */
  items: readonly Breadcrumb[];
}

/** Where the page is in the hierarchy. A trail on the web, a path bar on a Mac. */
export function Breadcrumbs({ items, ...props }: BreadcrumbsProps): React.ReactElement {
  const { strings } = useDesign();
  return (
    <nav aria-label={strings.breadcrumbs} {...props} data-slot="breadcrumbs">
      <ol data-slot="breadcrumbs-list" role="list">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li key={item.href ?? item.label} data-slot="breadcrumbs-item" data-selected={current ? '' : undefined}>
              {current || item.href === undefined ? (
                <span aria-current={current ? 'page' : undefined}>{item.label}</span>
              ) : (
                <a data-slot="breadcrumbs-link" href={item.href} onClick={item.onClick}>
                  {item.label}
                </a>
              )}
              {current ? null : (
                <span data-slot="breadcrumbs-separator" aria-hidden="true">
                  <Icon name="breadcrumbSeparator" />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
