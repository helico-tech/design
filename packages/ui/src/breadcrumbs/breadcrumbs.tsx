'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type * as React from 'react';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';

export interface BreadcrumbText {
  label: string;
  href?: undefined;
  render?: undefined;
  onClick?: undefined;
}

export interface BreadcrumbLink {
  label: string;
  href: string;
  /** For routers: `render={<Link to="/plans" />}`. */
  render?: useRender.ComponentProps<'a'>['render'];
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}

export interface BreadcrumbRouterLink extends Omit<BreadcrumbLink, 'href' | 'render'> {
  href?: string;
  render: NonNullable<BreadcrumbLink['render']>;
}

/** Only a link can be pressed, so `onClick` needs a `href` or a `render`. */
export type Breadcrumb = BreadcrumbLink | BreadcrumbRouterLink | BreadcrumbText;

export interface BreadcrumbsProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  /** From the top level to the current page. The last one is the current page and is not a link. */
  items: readonly Breadcrumb[];
}

function CrumbLink({ label, render, ...props }: BreadcrumbLink | BreadcrumbRouterLink): React.ReactElement {
  const ownProps: Record<string, unknown> = { 'data-slot': 'breadcrumbs-link', children: label };
  return useRender({ defaultTagName: 'a', render, props: mergeProps<'a'>(ownProps, props) });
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
            // Two levels can have the same name, and a trail never changes its order.
            // oxlint-disable-next-line react/no-array-index-key
            <li key={`${index} ${item.label}`} data-slot="breadcrumbs-item" data-selected={current ? '' : undefined}>
              {current || (item.href === undefined && item.render === undefined) ? (
                <span data-slot="breadcrumbs-text" aria-current={current ? 'page' : undefined}>
                  {item.label}
                </span>
              ) : (
                <CrumbLink {...item} />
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
