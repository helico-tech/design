'use client';

import type * as React from 'react';
import { Button } from '../button/button';
import { useSelectionWords } from '../core/selection-status';
import { useFocusAfterRemoval } from '../core/focus';
import type { IdSet } from '../core/id-set';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Toolbar } from '../toolbar/toolbar';
import type { bulkActionBarSpec } from './bulk-action-bar.spec';

export interface BulkActionBarProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The bar shows while something is chosen. Give it what the list has. */
  selection: IdSet;
  /** How many there are in the whole list, also of what the browser does not have. */
  total: number;
  /** How many of the chosen ones a filter hides now. People must know that an action is about them too. */
  elsewhere?: number;
  onClear: () => void;
  /** Adds "Select all 5,000". Give the list `everything`, and send the server the filter and what is in `ids`. */
  onSelectAll?: () => void;
  /** `ToolbarButton`s and `ToolbarGroup`s. What has no room goes into a menu. */
  children: React.ReactNode;
  placement?: (typeof bulkActionBarSpec.axes.placement)[number];
}

/** What people can do with everything that they chose in a `DataTable`, `List` or `Tree`, and how many that are. */
export function BulkActionBar({ selection, total, ...props }: BulkActionBarProps): React.ReactElement | null {
  const { count, words } = useSelectionWords(selection, total);
  return count === 0 ? null : <Bar {...props} count={count} words={words} total={total} />;
}

function Bar({
  count,
  words,
  total,
  elsewhere = 0,
  onClear,
  onSelectAll,
  children,
  placement = 'floating',
  ref,
  ...props
}: Omit<BulkActionBarProps, 'selection'> & { count: number; words: string }): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const bar = useFocusAfterRemoval(ref);
  const format = (value: number): string => numberFormatter(locale).format(value);
  const isAll = count >= total;
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
    <div role="group" aria-label={words} {...props} ref={bar} data-slot="bulk-action-bar" data-placement={placement}>
      {/* The list says the number to screen readers, or they would hear it twice. */}
      <span data-slot="bulk-action-bar-count">
        {words}
        {elsewhere > 0 ? `. ${fill(strings.selectedElsewhere, { count: format(elsewhere) })}` : null}
      </span>
      {onSelectAll && !isAll ? (
        <Button size="sm" variant="ghost" onClick={onSelectAll}>
          {fill(strings.selectEverything, { count: format(total) })}
        </Button>
      ) : null}
      <div data-slot="bulk-action-bar-actions">
        <Toolbar label={words} size="sm">
          {children}
        </Toolbar>
      </div>
      <IconButton size="sm" label={strings.clearSelection} icon={<Icon name="close" />} onClick={onClear} />
    </div>
  );
}
