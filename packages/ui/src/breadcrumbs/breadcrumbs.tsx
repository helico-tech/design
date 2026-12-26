'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { sticksOut, useRoom } from '../core/room';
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
  /**
   * `false` when `items` stops at the level above, because a heading beside the path names the current page. Then every
   * item is a link with a separator after it.
   */
  endsWithCurrent?: boolean;
}

const isLink = (item: Breadcrumb): item is BreadcrumbLink | BreadcrumbRouterLink =>
  item.href !== undefined || item.render !== undefined;

function CrumbLink({ label, render, ...props }: BreadcrumbLink | BreadcrumbRouterLink): React.ReactElement {
  const ownProps: Record<string, unknown> = {
    'data-slot': 'breadcrumbs-link',
    children: (
      <>
        <span data-slot="breadcrumbs-back" aria-hidden="true">
          <Icon name="back" />
        </span>
        {label}
      </>
    ),
  };
  return useRender({ defaultTagName: 'a', render, props: mergeProps<'a'>(ownProps, props) });
}

/** Shows only the way back when the whole path does not fit. All of it is in the attribute, so React draws nothing again. */
function fitPath(nav: HTMLElement): void {
  const list = nav.querySelector<HTMLElement>('[data-slot="breadcrumbs-list"]');
  if (!list || !sticksOut(list)) return;
  nav.toggleAttribute('data-collapsed', true);
  const focused = document.activeElement?.closest('[data-slot="breadcrumbs-item"]');
  if (focused && list.contains(focused) && !focused.hasAttribute('data-kept'))
    list.querySelector<HTMLElement>('[data-kept] > a')?.focus({ preventScroll: true });
}

/** Says when even the name of the way back is cut, so that a design can show something better than two letters of it. */
function markCut(nav: HTMLElement): void {
  const link = nav.querySelector('[data-kept] > a');
  if (nav.hasAttribute('data-collapsed') && link && link.scrollWidth > link.clientWidth)
    nav.toggleAttribute('data-cut', true);
}

/**
 * Where the page is in the hierarchy. A trail on the web, a path bar on a Mac. Without room for the whole path it shows
 * only the link to the level above, with an arrow back. The page itself has its name in its title.
 */
export function Breadcrumbs({ items, endsWithCurrent = true, ref, ...props }: BreadcrumbsProps): React.ReactElement {
  const { strings } = useDesign();
  const [root, setRoot] = React.useState<HTMLElement | null>(null);
  useRoom(root, {
    order: 0,
    reset: (nav) => {
      nav.toggleAttribute('data-collapsed', false);
      nav.toggleAttribute('data-cut', false);
    },
    fit: fitPath,
    finish: markCut,
  });
  const current = endsWithCurrent ? items.length - 1 : null;
  const wayBack = items.findLastIndex((item, index) => index !== current && isLink(item));
  const kept = wayBack === -1 ? items.length - 1 : wayBack;
  return (
    <nav
      aria-label={strings.breadcrumbs}
      {...props}
      ref={(element) => {
        setRoot(element);
        if (typeof ref === 'function') return ref(element);
        if (ref) ref.current = element;
      }}
      data-slot="breadcrumbs"
    >
      <ol data-slot="breadcrumbs-list" role="list">
        {items.map((item, index) => (
          <li
            // Two levels can have the same name, and a trail never changes its order.
            // oxlint-disable-next-line react/no-array-index-key
            key={`${index} ${item.label}`}
            data-slot="breadcrumbs-item"
            data-selected={index === current ? '' : undefined}
            data-kept={index === kept ? '' : undefined}
          >
            {index !== current && isLink(item) ? (
              <CrumbLink {...item} />
            ) : (
              <span data-slot="breadcrumbs-text" aria-current={index === current ? 'page' : undefined}>
                {item.label}
              </span>
            )}
            {index === current ? null : (
              <span data-slot="breadcrumbs-separator" aria-hidden="true">
                <Icon name="breadcrumbSeparator" />
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
