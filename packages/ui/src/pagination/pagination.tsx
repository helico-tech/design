'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { pageNumbers } from '../core/page-numbers';
import { sticksOut, useRoom } from '../core/room';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';

export interface PaginationProps extends Omit<React.ComponentProps<'nav'>, 'children'> {
  /** The open page, from 1. */
  page: number;
  /** How many there are. Or give `total` and `pageSize`. Without them there are only the two steps. */
  pageCount?: number;
  /** How many things there are on all pages together. */
  total?: number;
  pageSize?: number;
  /** Whether there is a next page, when nobody knows how many there are. */
  hasNext?: boolean;
  /** The address of a page. Then each page is a link, that people can open in a new window and a search engine finds. */
  getHref?: (page: number) => string;
  /** For routers: `renderLink={(page) => <Link to={...} />}`. */
  renderLink?: (page: number) => React.ReactElement;
  /** Without `getHref` this is how a page opens. With it, it is called before the browser follows the link. */
  onPageChange?: (page: number) => void;
}

interface PartProps extends Pick<PaginationProps, 'getHref' | 'onPageChange' | 'renderLink'> {
  to: number;
  /** There is no such page. It keeps its place and the focus, when people press until the end. */
  off?: boolean;
  onPress: () => void;
  own: Record<string, unknown>;
}

/** A link when there is an address, and else a button. */
function Part({ to, off = false, onPress, own, getHref, renderLink, onPageChange }: PartProps): React.ReactElement {
  const isLink = Boolean(getHref ?? renderLink);
  const kind = isLink ? { href: off ? undefined : getHref?.(to) } : ({ type: 'button' } as object);
  const press = off
    ? { 'data-disabled': '', 'aria-disabled': true, ...(isLink ? { role: 'link', tabIndex: 0 } : {}) }
    : {
        onClick: () => {
          onPress();
          onPageChange?.(to);
        },
      };
  const link = off ? undefined : renderLink?.(to);
  return useRender({
    defaultTagName: isLink ? 'a' : 'button',
    // Words that the app gave to its link would stand in place of the arrow.
    render: link && React.cloneElement(link, { children: own['children'] } as React.PropsWithChildren),
    props: mergeProps<'a'>(kind, own, press),
  });
}

/**
 * The way through a list that is cut into pages. The table or list says itself which rows it shows. When people only look
 * for one thing, a search is better than pages.
 */
export function Pagination({
  page,
  pageCount: ownCount,
  total,
  pageSize,
  hasNext,
  getHref,
  renderLink,
  onPageChange,
  ref,
  ...props
}: PaginationProps): React.ReactElement {
  const { strings } = useDesign();
  const hasNumbers = ownCount !== undefined || (total !== undefined && pageSize !== undefined);
  const locale = useLocale();
  const [root, setRoot] = React.useState<HTMLElement | null>(null);
  useRoom(root, {
    order: 0,
    reset: (nav) => nav.toggleAttribute('data-collapsed', !hasNumbers),
    fit: (nav) => {
      const list = nav.querySelector<HTMLElement>('[data-slot="pagination-list"]');
      if (list && sticksOut(list)) nav.toggleAttribute('data-collapsed', true);
    },
  });
  const known = ownCount ?? (total !== undefined && pageSize ? Math.ceil(total / pageSize) : undefined);
  // A list without anything in it still has the page that says so.
  const count = known === undefined ? undefined : Math.max(1, known);
  const write = (one: number): string => numberFormatter(locale).format(one);
  const summary =
    count === undefined
      ? fill(strings.currentPage, { page: write(page) })
      : fill(strings.pageOf, { page: write(page), count: write(count) });
  // The link of a router is another element than the step at the end, and the button of a page can go from the row.
  const pressed = React.useRef<string>(undefined);
  React.useLayoutEffect(() => {
    if (!root || !pressed.current || document.activeElement !== document.body) return;
    root.querySelector<HTMLElement>(pressed.current)?.focus();
    pressed.current = undefined;
  }, [root, page]);
  const link = { getHref, renderLink, onPageChange };
  const press = (selector: string) => (): void => {
    pressed.current = selector;
  };

  const step = (direction: 'next' | 'previous'): React.ReactElement => {
    // An old link can lead to a page that is no longer there. The way back goes to the last one that is.
    const to = direction === 'next' ? page + 1 : Math.min(page - 1, count ?? page);
    const off = to < 1 || (count === undefined ? direction === 'next' && !hasNext : to > count);
    const own = {
      'data-slot': 'pagination-step',
      'data-direction': direction,
      'aria-label': direction === 'next' ? strings.nextPage : strings.previousPage,
      children: <Icon name={direction === 'next' ? 'forward' : 'back'} />,
    };
    return (
      <li key={direction}>
        <Part
          {...link}
          to={to}
          off={off}
          onPress={press(`[data-slot="pagination-step"][data-direction="${direction}"]`)}
          own={own}
        />
      </li>
    );
  };

  return (
    <nav
      aria-label={strings.pages}
      {...props}
      ref={(element) => {
        setRoot(element);
        if (typeof ref === 'function') return ref(element);
        if (ref) ref.current = element;
      }}
      data-slot="pagination"
      data-collapsed={hasNumbers ? undefined : ''}
    >
      <ul data-slot="pagination-list" role="list">
        {step('previous')}
        {count === undefined
          ? null
          : pageNumbers(page, count).map((entry) =>
              typeof entry === 'number' ? (
                <li key={entry} data-number="">
                  <Part
                    {...link}
                    to={entry}
                    onPress={press('[data-slot="pagination-page"][data-selected]')}
                    own={{
                      'data-slot': 'pagination-page',
                      'data-selected': entry === page ? '' : undefined,
                      'aria-current': entry === page ? 'page' : undefined,
                      'aria-label': fill(strings.currentPage, { page: write(entry) }),
                      children: write(entry),
                    }}
                  />
                </li>
              ) : (
                <li key={entry} data-number="" data-slot="pagination-gap" aria-hidden="true">
                  …
                </li>
              ),
            )}
        <li data-slot="pagination-summary">{summary}</li>
        {step('next')}
      </ul>
    </nav>
  );
}
