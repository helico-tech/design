'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Rows of a table cannot have the layout that these have. */

import * as React from 'react';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import { hasContent } from '../core/has-content';
import { hasId, type IdSet, everything, nothing, withIds } from '../core/id-set';
import { type Line, makeLines, type RowLine } from '../core/lines';
import type { StatusProps } from '../core/status';
import { SelectionStatus } from '../core/selection-status';
import { useChoice } from '../core/use-choice';
import { useControlled } from '../core/use-controlled';
import { useLineFocus } from '../core/use-line-focus';
import { useOwnElement } from '../core/use-own-element';
import { useVirtualLines } from '../core/use-virtual-lines';
import { useDesign } from '../design/provider';
import { useResolvedTokens } from '../design/use-resolved-tokens';
import { EmptyState } from '../empty-state/empty-state';
import { Icon } from '../icons/icon';
import { Skeleton } from '../skeleton/skeleton';
import type { listSpec } from './list.spec';

/** What a row shows. */
export interface ListItemContent extends StatusProps {
  /** An `Avatar`, an icon or a small picture. */
  media?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Short facts at the end of the first line, such as a date. */
  meta?: React.ReactNode;
  /** `IconButton`s. The same actions must also be somewhere that people find without a pointer. */
  actions?: React.ReactNode;
  /** Nobody has seen it yet. It has a mark and heavier words, and screen readers say it. */
  unread?: boolean;
}

export interface ListGroups<Item> {
  /** The name of its group. The groups stand in the order in which their first items come. */
  of: (item: Item) => string;
  label?: (group: string, items: readonly Item[]) => React.ReactNode;
  /** People can close a group. */
  collapsible?: boolean;
}

export interface ListProps<Item> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  /** What is in it. Screen readers say it. */
  label: string;
  items: readonly Item[];
  getKey: (item: Item) => string;
  renderItem: (item: Item) => ListItemContent;
  /** People cannot open or choose it. The keys still go over it, so that they can read it. */
  isDisabled?: (item: Item) => boolean;
  groups?: ListGroups<Item>;
  /** The names of the open groups. All of them at the start. */
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;
  /**
   * `single` chooses what the keys go to, as in a list of mail beside a message. `multiple` does the same, and Shift, Ctrl
   * and Command choose more.
   */
  selectionMode?: 'multiple' | 'none' | 'single';
  /** Shows a box in each row. A press on the row then opens it, and does not choose it. */
  boxes?: boolean;
  selection?: IdSet;
  defaultSelection?: IdSet;
  onSelectionChange?: (selection: IdSet) => void;
  /** Enter, or a press on the row. */
  onItemPress?: (item: Item) => void;
  /** The key of the one that is open beside the list. */
  current?: string | null;
  /** What people type to go to an item. Leave it out when single letters do something else, such as E for archive. */
  getText?: (item: Item) => string;
  lines?: (typeof listSpec.axes.lines)[number];
  /** The list takes the height of its place. Without it, it is as high as its rows, up to the height of the window. */
  fill?: boolean;
  /** Items that come above what people read do not move it. */
  holdPlace?: boolean;
  /** Stays at the end when items come there, if people are at the end. */
  follow?: boolean;
  loading?: boolean;
  /** An `EmptyState` that says why there is nothing. */
  empty?: React.ReactNode;
  /** How many there are, when `items` is only the first part. */
  total?: number;
  more?: 'failed' | 'loading' | 'ready';
  /** Asked when people come near the end, and by the button "Load more". */
  onMore?: () => void;
}

const loadingRows = [0, 1, 2, 3, 4, 5];
/** So many rows before the end it asks for more. */
const nearEnd = 10;

/**
 * Records below each other, up to 100,000 of them: messages, tasks, files. The keys go through it as one thing. For a few
 * rows with other content use `ItemGroup`, for facts in columns `DataTable`, and for things in things `Tree`.
 */
export function List<Item>({
  label,
  items,
  getKey,
  renderItem,
  isDisabled,
  groups,
  open: openProp,
  defaultOpen = everything,
  onOpenChange,
  selectionMode = 'none',
  boxes = false,
  selection: selectionProp,
  defaultSelection = nothing,
  onSelectionChange,
  onItemPress,
  current,
  getText,
  lines: linesLook = '2',
  fill = false,
  holdPlace,
  follow,
  loading = false,
  empty,
  total,
  more,
  onMore,
  ref,
  ...props
}: ListProps<Item>): React.ReactElement {
  const { direction, strings } = useDesign();
  const [root, setRoot] = useOwnElement(ref);
  const [open, setOpen] = useControlled(openProp, defaultOpen, onOpenChange);
  const groupOf = groups?.of;
  const lines = React.useMemo(
    () => makeLines<Item>({ rows: items, getKey, groupOf, open: nothing, openGroups: open }),
    [items, getKey, groupOf, open],
  );
  const [selection, setSelection] = useControlled(selectionProp, defaultSelection, onSelectionChange);
  const canClose = groups?.collapsible ?? false;
  const canChoose = selectionMode !== 'none';
  const hasBoxes = boxes && selectionMode === 'multiple';
  const keys = React.useMemo(
    () => lines.flatMap((line) => (line.kind === 'row' && !isDisabled?.(line.row) ? [line.key] : [])),
    [lines, isDisabled],
  );
  const choice = useChoice(selection, setSelection, keys, selectionMode === 'single' ? 'single' : 'multiple');
  const toggleOpen = (group: string): void => setOpen(withIds(open, [group], !hasId(open, group)));
  const keyAt = React.useCallback((index: number): string => lines[index]?.key ?? '', [lines]);

  const press = (line: RowLine<Item>): void => {
    if (!isDisabled?.(line.row)) onItemPress?.(line.row);
  };
  const { place, moveTo, register, handlers } = useLineFocus({
    count: lines.length,
    keyAt,
    direction,
    scroller: root,
    textAt: getText
      ? (index) => {
          const line = lines[index];
          return line?.kind === 'row' ? getText(line.row) : undefined;
        }
      : undefined,
    onKey: (event, { index }) => {
      const line = lines[index];
      if (!line) return false;
      const { key } = event;
      const isJump = event.ctrlKey || event.metaKey;
      if (line.kind === 'group') {
        if (!groups?.collapsible || isJump) return false;
        const opens = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
        const closes = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
        const does =
          key === 'Enter' || key === ' ' || (key === opens && !line.isOpen) || (key === closes && line.isOpen);
        if (does) toggleOpen(line.group);
        return does;
      }
      if (line.kind !== 'row') return false;
      if (selectionMode === 'multiple' && isJump && key.toLowerCase() === 'a') {
        if (choice.share !== 'all') choice.chooseShown();
        return true;
      }
      if (isJump) return false;
      if (hasBoxes && key === 'Escape' && (selection.ids.size > 0 || selection.mode === 'exclude')) {
        event.stopPropagation();
        choice.clear();
        return true;
      }
      if (key === ' ') {
        if (canChoose && !isDisabled?.(line.row)) choice.choose(line.key, event.shiftKey ? 'range' : 'toggle');
        else if (!canChoose) press(line);
        return true;
      }
      if (key !== 'Enter') return false;
      press(line);
      return true;
    },
    onMove: (index, { extend }) => {
      const line = lines[index];
      if (!canChoose || line?.kind !== 'row' || isDisabled?.(line.row)) return;
      if (extend) choice.choose(line.key, 'range');
      else if (hasBoxes) choice.startAt(line.key);
      else choice.choose(line.key, 'replace');
    },
  });

  const row = useResolvedTokens(['row'])?.row ?? 32;
  const { parts, measure, isVirtual } = useVirtualLines({
    count: lines.length,
    keyAt,
    scroller: root,
    estimate: linesLook === '1' ? row : row + 20 * (Number(linesLook) - 1),
    keep: [place.index],
    ...(holdPlace === undefined ? {} : { holdPlace }),
    ...(follow === undefined ? {} : { follow }),
  });
  const last = parts.findLast((part) => part.kind === 'lines')?.indexes.at(-1) ?? 0;
  const wantsMore = more === 'ready' && lines.length > 0 && !loading && last >= lines.length - nearEnd;
  const askMore = React.useEffectEvent(() => onMore?.());
  React.useEffect(() => {
    if (wantsMore) askMore();
  }, [wantsMore, lines.length]);

  const drawLine = (index: number): React.ReactElement | null => {
    const line = lines[index];
    if (!line || line.kind === 'detail') return null;
    const shared = { index, isActive: place.index === index, register, measure };
    if (line.kind === 'group') {
      return (
        <GroupLineView
          key={line.key}
          {...shared}
          line={line}
          onToggle={canClose ? () => toggleOpen(line.group) : undefined}
        >
          {groups?.label?.(line.group, line.rows) ?? line.group}
        </GroupLineView>
      );
    }
    const isOff = isDisabled?.(line.row) ?? false;
    return (
      <ItemLineView
        key={line.key}
        {...shared}
        line={line}
        content={renderItem(line.row)}
        level={canClose ? line.level : undefined}
        disabled={isOff}
        isChosen={canChoose ? hasId(selection, line.key) : undefined}
        isCurrent={line.key === current}
        isPressable={canChoose || onItemPress !== undefined}
        onToggleChosen={hasBoxes ? (extend) => choice.choose(line.key, extend ? 'range' : 'toggle') : undefined}
        onPress={(event) => {
          moveTo(index);
          if (isOff) return;
          const extend = event.shiftKey;
          const toggle = event.ctrlKey || event.metaKey;
          if (canChoose && !hasBoxes) choice.choose(line.key, extend ? 'range' : toggle ? 'toggle' : 'replace');
          else if (hasBoxes && (extend || toggle)) {
            choice.choose(line.key, extend ? 'range' : 'toggle');
            return;
          }
          if (!extend && !toggle) press(line);
        }}
      />
    );
  };

  return (
    <>
      <div
        {...props}
        ref={setRoot}
        // Only rows of a tree can say that they are open.
        role={canClose ? 'treegrid' : 'grid'}
        aria-label={label}
        aria-rowcount={groups ? undefined : (total ?? lines.length)}
        aria-multiselectable={selectionMode === 'multiple' || undefined}
        aria-busy={loading || undefined}
        // Gets the focus when the last row goes away.
        tabIndex={-1}
        data-slot="list"
        data-lines={linesLook}
        data-fill={fill ? '' : undefined}
        data-loading={loading ? '' : undefined}
        data-empty={lines.length === 0 && !loading ? '' : undefined}
        {...handlers}
      >
        {parts.map((part) =>
          part.kind === 'space' ? (
            <div key={part.id} role="presentation" aria-hidden="true">
              <div data-slot="list-space" style={{ height: part.size }} />
            </div>
          ) : (
            <div key={part.id} role={isVirtual ? 'rowgroup' : 'presentation'}>
              {part.indexes.map(drawLine)}
            </div>
          ),
        )}
        {lines.length === 0 && loading
          ? loadingRows.map((one) => (
              <div key={one} data-slot="list-item" data-tone="neutral" aria-hidden="true">
                <div data-slot="list-item-content">
                  <Skeleton width="lg" />
                </div>
              </div>
            ))
          : null}
        {lines.length === 0 && !loading ? (
          <div role="row">
            <div role="gridcell" data-slot="list-empty">
              {empty ?? <EmptyState size="sm" title={strings.noRows} />}
            </div>
          </div>
        ) : null}
        {more && lines.length > 0 ? (
          <div role="row">
            <div role="gridcell" data-slot="list-more" data-loading={more === 'loading' ? '' : undefined}>
              {more === 'failed' ? <span role="alert">{strings.loadFailed}</span> : null}
              <Button size="sm" loading={more === 'loading'} onClick={() => onMore?.()}>
                {more === 'failed' ? strings.retry : strings.loadMore}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
      {selectionMode === 'multiple' ? (
        <SelectionStatus quiet={!hasBoxes} selection={selection} total={total ?? keys.length} loading={loading} />
      ) : null}
    </>
  );
}

interface LineViewProps {
  index: number;
  isActive: boolean;
  register: (key: string, element: HTMLElement | null) => void;
  measure: (element: HTMLElement | null) => void;
}

function useLine(key: string, { register, measure }: LineViewProps): React.RefObject<HTMLDivElement | null> {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    register(key, ref.current);
    measure(ref.current);
    return () => register(key, null);
  }, [key, register, measure]);
  return ref;
}

function GroupLineView<Item>({
  line,
  onToggle,
  children,
  ...view
}: LineViewProps & {
  line: Extract<Line<Item>, { kind: 'group' }>;
  onToggle: (() => void) | undefined;
  children: React.ReactNode;
}): React.ReactElement {
  const { strings } = useDesign();
  const ref = useLine(line.key, view);
  const id = React.useId();
  return (
    <div
      ref={ref}
      role="row"
      tabIndex={view.isActive ? 0 : -1}
      aria-level={onToggle ? 1 : undefined}
      aria-expanded={onToggle ? line.isOpen : undefined}
      aria-labelledby={id}
      data-slot="list-group"
      data-index={view.index}
      data-open={line.isOpen ? '' : undefined}
    >
      <div role="gridcell">
        {onToggle ? (
          <button
            type="button"
            aria-label={strings.expand}
            aria-describedby={id}
            aria-expanded={line.isOpen}
            data-slot="list-group-toggle"
            data-open={line.isOpen ? '' : undefined}
            onClick={onToggle}
          >
            <Icon name="disclosure" />
          </button>
        ) : null}
        <span id={id} data-slot="list-group-name">
          {children}
        </span>
        <span data-slot="list-group-count">{line.rows.length}</span>
      </div>
    </div>
  );
}

/** What does something itself. A press on it is not a press on the row. */
const controls = 'a, button, input, select, textarea, label, [tabindex="0"]:not([role="row"]), [contenteditable]';

function ItemLineView<Item>({
  line,
  content: { media, title, description, meta, actions, unread, tone = 'neutral', struck },
  level,
  disabled,
  isChosen,
  isCurrent,
  isPressable,
  onToggleChosen,
  onPress,
  ...view
}: LineViewProps & {
  line: RowLine<Item>;
  content: ListItemContent;
  level: number | undefined;
  disabled: boolean;
  isChosen: boolean | undefined;
  isCurrent: boolean;
  isPressable: boolean;
  onToggleChosen: ((extend: boolean) => void) | undefined;
  onPress: (event: React.MouseEvent) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const ref = useLine(line.key, view);
  const id = React.useId();
  const extend = React.useRef(false);
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- `useLineFocus` hears the keys of all rows.
    <div
      ref={ref}
      role="row"
      tabIndex={view.isActive ? 0 : -1}
      aria-rowindex={view.index + 1}
      aria-level={level}
      aria-selected={disabled ? undefined : isChosen}
      aria-current={isCurrent || undefined}
      aria-disabled={disabled || undefined}
      data-slot="list-item"
      data-index={view.index}
      data-tone={tone}
      data-selected={isChosen ? '' : undefined}
      data-current={isCurrent ? '' : undefined}
      data-unread={unread ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-struck={struck ? '' : undefined}
      data-pressable={isPressable && !disabled ? '' : undefined}
      // A press with Shift would also mark the text between two rows.
      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
      onClick={(event) => {
        const { target, currentTarget } = event;
        // Popups are elsewhere in the page, and React still sends their clicks here.
        if (!(target instanceof Element) || !currentTarget.contains(target)) return;
        if (event.defaultPrevented || target.closest(controls)) return;
        onPress(event);
      }}
    >
      {onToggleChosen ? (
        <div role="gridcell" data-slot="list-item-select">
          <Checkbox
            id={`${id}-box`}
            size="sm"
            aria-label={strings.selectRow}
            aria-labelledby={`${id}-box ${id}-title`}
            disabled={disabled}
            checked={isChosen}
            onClickCapture={(event) => {
              extend.current = event.shiftKey;
            }}
            onCheckedChange={() => onToggleChosen(extend.current)}
          />
        </div>
      ) : null}
      <div role="gridcell" data-slot="list-item-content">
        {media ? <span data-slot="list-item-media">{media}</span> : null}
        <span id={`${id}-title`} data-slot="list-item-title">
          {unread ? <span data-visually-hidden="">{strings.unread} </span> : null}
          {struck ? (
            <>
              <s>{title}</s> <span data-visually-hidden="">{struck}</span>
            </>
          ) : (
            title
          )}
        </span>
        {hasContent(meta) ? <span data-slot="list-item-meta">{meta}</span> : null}
        {hasContent(description) ? <span data-slot="list-item-description">{description}</span> : null}
      </div>
      {actions ? (
        <div role="gridcell" data-slot="list-item-actions">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
