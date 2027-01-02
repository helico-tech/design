'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Rows of a table cannot stand beside each other. */

import { mergeProps } from '@base-ui/react/merge-props';
import * as React from 'react';
import { Checkbox } from '../checkbox/checkbox';
import { ControlSizeProvider } from '../core/control-size';
import { cutName } from '../core/cut-name';
import { hasContent } from '../core/has-content';
import { firstChosen, type IdSet, nothing } from '../core/id-set';
import { makeLines } from '../core/lines';
import { MoreButton } from '../core/more-button';
import { isPressOn } from '../core/pressed-line';
import { SelectionStatus } from '../core/selection-status';
import { useAskMore } from '../core/use-ask-more';
import { isInChoice } from '../core/use-choice';
import { useControlled } from '../core/use-controlled';
import { useElementWidth } from '../core/use-element-width';
import { useLineChoice } from '../core/use-line-choice';
import { useLineFocus } from '../core/use-line-focus';
import { useOwnElement } from '../core/use-own-element';
import { useSameAnswers } from '../core/use-same-answers';
import { useVirtualLines } from '../core/use-virtual-lines';
import { useDesign } from '../design/provider';
import { EmptyState } from '../empty-state/empty-state';
import { InlineEdit, type InlineEditProps } from '../inline-edit/inline-edit';
import { Skeleton } from '../skeleton/skeleton';
import type { collectionGridSpec } from './collection-grid.spec';
import { type GridRow, gridRows, itemAfterKey } from './grid-rows';
import { type DrawnBox, useBoxChoice } from './use-box-choice';
import { useHoldFirst } from './use-hold-first';

/** What an item shows. */
export interface CollectionGridItemContent {
  /** A picture or an icon. Give a picture no words of its own: the name says what it is. */
  media: React.ReactNode;
  /**
   * Another look of the name, such as with a `Highlight`. Of a text the middle is cut out where there is no room, so that people
   * can tell "Report 1.pdf" from "Report 2.pdf". Of something else the end is cut off.
   */
  title?: React.ReactNode;
  /** One short fact, such as a size or a date. */
  description?: React.ReactNode;
  /**
   * One `IconButton`, or a `Menu` with one, in a corner over the item. With a pointer it shows only while people are at the item.
   * The same actions must also be somewhere that people find without it, such as in a `ContextMenu`.
   */
  actions?: React.ReactNode;
}

export interface CollectionGridGroups<Item> {
  /** The name of its group. The groups stand in the order in which their first items come. */
  of: (item: Item) => string;
  label?: (group: string, items: readonly Item[]) => React.ReactNode;
}

export interface CollectionGridRename<Item> {
  /** As `onCommit` of `InlineEdit`: with a promise the field waits, and a text says why the name was not saved. */
  onCommit: (item: Item, name: string) => ReturnType<InlineEditProps['onCommit']>;
  validate?: (item: Item, name: string) => string | null | undefined;
  /** What is selected at the start: `[0, 6]` for "report" in "report.pdf". */
  selectRange?: InlineEditProps['selectRange'];
}

export interface CollectionGridProps<Item> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  /** What is in it. Screen readers say it. */
  label: string;
  items: readonly Item[];
  getKey: (item: Item) => string;
  /** Shown with the item. People also type it to go there. */
  getName: (item: Item) => string;
  renderItem: (item: Item) => CollectionGridItemContent;
  /** People cannot open or choose it. The keys still go over it, so that they can read it. */
  isDisabled?: (item: Item) => boolean;
  groups?: CollectionGridGroups<Item>;
  /** `edge` shows no names, only to screen readers. Use it for pictures that say enough. */
  layout?: (typeof collectionGridSpec.axes.layout)[number];
  /** The least width of an item, in pixels. Give it from a `Slider` to zoom. What people see first stays there. */
  itemSize?: number;
  /**
   * `single` chooses what the keys go to. `multiple` does the same, and Shift, Ctrl, Command and a box that people draw choose
   * more.
   */
  selectionMode?: 'multiple' | 'none' | 'single';
  /** Shows a box on each item, as a finger needs to choose more. A press on the item then opens it, and does not choose it. */
  boxes?: boolean;
  selection?: IdSet;
  defaultSelection?: IdSet;
  onSelectionChange?: (selection: IdSet) => void;
  /** Show a remembered item as the first tab stop without taking focus when the view mounts. */
  defaultActiveId?: string;
  /** The id of the item that received focus. */
  onActiveIdChange?: (id: string) => void;
  /** Enter or a double press. One press is enough with a finger, and where a press does not choose. */
  onOpen?: (item: Item) => void;
  /** F2 makes a field of the name. */
  rename?: CollectionGridRename<Item>;
  /** The key of the item that gets a new name, for an app that also starts it from a menu. */
  renaming?: string | null;
  onRenamingChange?: (key: string | null) => void;
  /** The grid takes the height of its place. Without it, it is as high as its rows, up to the height of the window. */
  fill?: boolean;
  loading?: boolean;
  /** An `EmptyState` that says why there is nothing. */
  empty?: React.ReactNode;
  /** How many there are, when `items` is only the first part. */
  total?: number;
  more?: 'failed' | 'loading' | 'ready';
  /** Asked when people come near the end, and by the button "Load more". */
  onMore?: () => void;
}

const loadingItems = Array.from({ length: 12 }, (_, index) => index);
/** So many rows before the end it asks for more. */
const nearEnd = 4;
/** Below the picture, before a row is measured. */
const wordsHeight = 56;
const itemSlot = '[data-slot="collection-grid-item"]';

/**
 * Things beside and below each other, up to 10,000 of them: files as icons, pictures in a library. The arrow keys go both ways.
 * For things with facts to compare use `DataTable`, for messages `List`, and for a few cards that each do their own thing `Grid`.
 */
export function CollectionGrid<Item>({
  label,
  items,
  getKey: getKeyProp,
  getName,
  renderItem,
  isDisabled: isDisabledProp,
  groups,
  layout = 'icons',
  itemSize = 120,
  selectionMode = 'none',
  boxes = false,
  selection: selectionProp,
  defaultSelection = nothing,
  onSelectionChange,
  defaultActiveId,
  onActiveIdChange,
  onOpen,
  rename,
  renaming: renamingProp,
  onRenamingChange,
  fill = false,
  loading = false,
  empty,
  total,
  more,
  onMore,
  ref,
  style,
  ...props
}: CollectionGridProps<Item>): React.ReactElement {
  const { direction, strings } = useDesign();
  const selectId = React.useId();
  const groupId = React.useId();
  const [root, setRoot] = useOwnElement(ref);
  const width = useElementWidth(root);
  const [columns, setColumns] = React.useState(1);
  const getKey = useSameAnswers(items, getKeyProp);
  const isDisabled = useSameAnswers(items, isDisabledProp);
  const groupOf = useSameAnswers(items, groups?.of);
  const { rows, things, lineCount } = React.useMemo(
    () => gridRows(makeLines<Item>({ rows: items, getKey, groupOf, open: nothing }), columns),
    [items, getKey, groupOf, columns],
  );
  const [selection, setSelection] = useControlled(selectionProp, defaultSelection, onSelectionChange);
  const [renaming, setRenaming] = useControlled<string | null>(renamingProp, null, onRenamingChange);
  const canChoose = selectionMode !== 'none';
  const hasBoxes = boxes && selectionMode === 'multiple';
  const isOffAt = (index: number): boolean => {
    const thing = things[index];
    return !thing || (isDisabled?.(thing.item) ?? false);
  };
  const keys = React.useMemo(
    () => things.flatMap(({ key, item }) => (isDisabled?.(item) ? [] : [key])),
    [things, isDisabled],
  );
  const keyAt = React.useCallback((index: number): string => things[index]?.key ?? '', [things]);
  const choosing = useLineChoice({
    value: selection,
    onChange: setSelection,
    keys,
    mode: selectionMode,
    hasBoxes,
    keyAt,
    canChooseAt: (index) => !isOffAt(index),
  });
  const { choice } = choosing;
  const open = (index: number): void => {
    const thing = things[index];
    if (thing && !isOffAt(index)) onOpen?.(thing.item);
  };

  /** Up and Down go on in the same column after a row that is too short for it. */
  const [wish, setWish] = React.useState<{ key: string; column: number; shape: string } | null>(null);
  /** The same thing at another place is another start. */
  const shapeAt = (index: number): string => `${columns} ${things[index]?.column}`;
  const { place, moveTo, register, handlers } = useLineFocus({
    count: things.length,
    keyAt,
    defaultActiveId,
    onActiveIdChange,
    direction,
    scroller: root,
    textAt: (index) => {
      const thing = things[index];
      return thing && getName(thing.item);
    },
    startsAt: canChoose ? firstChosen(selection, things.length, keyAt) : undefined,
    thingAt: (index) => (isOffAt(index) ? undefined : things[index]?.item),
    after: (key, index, page, accepts) => {
      const column = wish?.key === keyAt(index) && wish.shape === shapeAt(index) ? wish.column : undefined;
      const next = itemAfterKey({ key, index, page, rows, things, direction, column, accepts });
      if (next) setWish({ key: keyAt(next.index), column: next.column, shape: shapeAt(next.index) });
      return next?.index;
    },
    onKey: (event, { index }) => {
      if (choosing.onKey(event, index)) return true;
      const { key } = event;
      if (event.ctrlKey || event.metaKey) return false;
      if (key === 'F2' && rename && !isOffAt(index)) {
        setRenaming(keyAt(index));
        return true;
      }
      if (key !== 'Enter' && key !== ' ') return false;
      open(index);
      return true;
    },
    onMove: (index, { extend }) => {
      // Letters, or a preview that went on.
      setWish((before) => (before?.key === keyAt(index) ? before : null));
      choosing.onMove(index, extend, place.index);
    },
  });
  const active = things[place.index];
  /** People who hear the page know the group where they come in it, and not again at each thing in it. */
  const [entry, setEntry] = React.useState<{ key?: string; group?: string | undefined; isNew: boolean }>({
    isNew: true,
  });
  if (active && active.key !== entry.key)
    setEntry({ key: active.key, group: active.group?.name, isNew: active.group?.name !== entry.group });

  const renamed = renaming === null ? -1 : things.findIndex(({ key }) => key === renaming);
  const canRename = renamed !== -1 && !isOffAt(renamed);
  /** What had the field. A key that still has to come is not one that went away. */
  const lastRenamed = React.useRef<string | null>(null);
  const endRenaming = React.useEffectEvent(() => setRenaming(null));
  React.useEffect(() => {
    if (renaming !== null && !canRename && lastRenamed.current === renaming) endRenaming();
    lastRenamed.current = canRename ? renaming : null;
  }, [renaming, canRename]);
  const mediaHeight = { icons: itemSize * 0.6, tiles: itemSize * 0.75, edge: itemSize }[layout];
  const { parts, measure, isVirtual, extentOf, showFirst } = useVirtualLines({
    count: rows.length,
    keyAt: React.useCallback((index: number): string => rows[index]?.key ?? '', [rows]),
    scroller: root,
    estimate: Math.round(mediaHeight) + (layout === 'edge' ? 0 : wordsHeight),
    includeMargins: true,
    // The name of the group is what people hear of it.
    keep: [active?.row ?? 0, active?.group?.row ?? -1, things[renamed]?.row ?? -1],
    minimum: 12,
    // A row is as high as three or more of a list, and has ten things in it.
    overscan: 2,
    atOnce: 2,
  });
  const shownRows = parts.flatMap((part) => (part.kind === 'lines' ? part.indexes : []));

  // The browser makes the columns, also in the HTML of a server. The keys and the rows need to know how many.
  React.useLayoutEffect(() => {
    if (!root) return;
    // A strict content policy blocks the `style` in the HTML of a server.
    root.style.setProperty('--ui-item-size', String(itemSize));
    const tracks = getComputedStyle(root).gridTemplateColumns;
    // oxlint-disable-next-line react/set-state-in-effect -- Only the page knows it, and it must be right in the first picture.
    setColumns(tracks.endsWith('px') ? tracks.split(' ').length : 1);
  }, [root, width, itemSize, layout]);

  const elementsInPage = (): { index: number; element: HTMLElement }[] => {
    const elements = root?.querySelectorAll<HTMLElement>(itemSlot) ?? [];
    const indexes = shownRows.flatMap((row) => itemsOf(rows[row]));
    return indexes.flatMap((index, at) => {
      const element = elements[at];
      return element ? [{ index, element }] : [];
    });
  };
  const holding = useHoldFirst({
    root,
    shape: `${columns} ${itemSize} ${layout}`,
    firstInSight: () => {
      const top = root?.scrollTop ?? 0;
      const found = elementsInPage().find(({ element }) => element.offsetTop + element.offsetHeight / 2 > top);
      return found && keyAt(found.index);
    },
    show: (key) => {
      const row = things.find((thing) => thing.key === key)?.row;
      if (row === undefined) return;
      if (isVirtual) showFirst(row);
      else root?.scrollTo({ top: elementsInPage().find(({ index }) => things[index]?.row === row)?.element.offsetTop });
    },
  });

  const hitsOf = (box: DrawnBox): string[] => {
    const inPage = elementsInPage();
    const extents = new Map<number, { start: number; end: number }>();
    const across = new Map<number, { left: number; right: number }>();
    for (const { index, element } of inPage) {
      const thing = things[index];
      if (!thing) continue;
      const { offsetTop, offsetHeight, offsetLeft, offsetWidth } = element;
      extents.set(thing.row, { start: offsetTop, end: offsetTop + offsetHeight });
      across.set(thing.column, { left: offsetLeft, right: offsetLeft + offsetWidth });
    }
    // The rows that are not in the page count from the first row, and the others from the edge of the grid.
    const [known] = extents;
    const before = known ? known[1].start - (extentOf(known[0])?.start ?? 0) : 0;
    const inBox = new Set([...across].filter(([, at]) => at.right > box.left && at.left < box.right).map(([at]) => at));
    return rows.flatMap((row, number) => {
      if (row.kind === 'group') return [];
      const far = extentOf(number);
      const extent = extents.get(number) ?? (far && { start: far.start + before, end: far.end + before });
      if (!extent || extent.end <= box.top || extent.start >= box.bottom) return [];
      return itemsOf(row).flatMap((index) => {
        const thing = things[index];
        return thing && inBox.has(thing.column) && !isOffAt(index) ? [thing.key] : [];
      });
    });
  };
  const drawing = useBoxChoice({
    root,
    enabled: selectionMode === 'multiple',
    value: selection,
    onChange: setSelection,
    hitsOf,
    onEnd: (key) => {
      choice.startAt(key);
      moveTo(things.findIndex((thing) => thing.key === key));
    },
  });

  const hasAll = total === undefined ? more === undefined : total === items.length;
  useAskMore({
    wanted: more === 'ready' && rows.length > 0 && !loading && (shownRows.at(-1) ?? 0) >= rows.length - nearEnd,
    count: things.length,
    lastKey: keyAt(things.length - 1),
    onMore,
  });

  /** Older browsers do not say it with the click. */
  const [isTouch, setTouch] = React.useState(false);
  const own: React.ComponentProps<'div'> = {
    onPointerDown: ({ pointerType }) => setTouch(pointerType === 'touch'),
    onMouseDown: (event) => {
      if (!(event.target instanceof Element) || !root?.contains(event.target)) return;
      setWish(null);
      if (event.target.closest(`${itemSlot}, button`)) return;
      // The keys would stop here. What people see stays where it is.
      event.preventDefault();
      root.querySelector<HTMLElement>(`${itemSlot}[tabindex="0"]`)?.focus({ preventScroll: true });
    },
    onClick: (event) => {
      const isGround = event.target === root && !event.shiftKey && !event.ctrlKey && !event.metaKey;
      if (isGround && canChoose && !hasBoxes) choice.clear();
    },
  };

  /**
   * Around each thing in the grid. An element with a `data-slot` that comes or goes makes Chromium give everything beside it its
   * style again, as in `useVirtualLines`. And with one for each thing, one that goes to another row stays, with the words in its
   * field. It has the layout, so that a design can ask for that right around an item.
   */
  const cellProps = { role: 'presentation', 'data-layout': layout } as const;
  const drawItem = (index: number, isFirst: boolean): React.ReactElement | null => {
    const thing = things[index];
    if (!thing) return null;
    const { key, item, row, line, group } = thing;
    const isOff = isOffAt(index);
    const name = getName(item);
    return (
      <div key={key} {...cellProps}>
        <GridItem
          itemKey={key}
          row={row}
          line={line}
          isFirst={isFirst}
          isActive={place.index === index}
          register={register}
          measure={measure}
          name={name}
          content={renderItem(item)}
          groupId={
            group && (group.start === index || (place.index === index && entry.isNew))
              ? `${groupId}-${group.start}`
              : undefined
          }
          selectId={selectId}
          disabled={isOff}
          isChosen={canChoose ? isInChoice(selection, key, isOff) : undefined}
          isPressable={canChoose || onOpen !== undefined}
          onToggleChosen={hasBoxes ? (extend) => choice.choose(key, extend ? 'range' : 'toggle') : undefined}
          onPress={(event) => {
            moveTo(index);
            if (choosing.onPress(event, index, place.index) && (!canChoose || hasBoxes || isTouch)) open(index);
          }}
          onDoublePress={() => {
            if (canChoose && !hasBoxes && !isTouch) open(index);
          }}
          editor={
            rename && renaming === key && !isOff ? (
              <InlineEdit
                editing
                trigger="keys"
                size="sm"
                label={strings.itemName}
                value={name}
                onCommit={(next) => rename.onCommit(item, next)}
                validate={rename.validate && ((next) => rename.validate?.(item, next))}
                selectRange={rename.selectRange}
                onEditingChange={(isEditing) => !isEditing && setRenaming(null)}
              />
            ) : undefined
          }
        />
      </div>
    );
  };
  const drawRow = (number: number): (React.ReactElement | null)[] => {
    const row = rows[number];
    if (row?.kind !== 'group') return itemsOf(row).map((index, at) => drawItem(index, at === 0));
    return [
      <div key={row.key} {...cellProps}>
        <GroupRow row={number} line={row.line} measure={measure}>
          <span id={`${groupId}-${row.start}`}>{groups?.label?.(row.group, row.items) ?? row.group}</span>
        </GroupRow>
      </div>,
    ];
  };

  const isEmpty = things.length === 0;
  return (
    <>
      <div
        {...mergeProps<'div'>(own, holding, drawing.handlers, handlers, props)}
        ref={setRoot}
        role="grid"
        aria-label={label}
        // Each thing is a row of its own: how many stand beside each other depends on the window, and says nothing.
        aria-rowcount={hasAll ? lineCount : groups ? -1 : (total ?? -1)}
        aria-multiselectable={selectionMode === 'multiple' || undefined}
        aria-busy={loading || undefined}
        // Gets the focus when the last item goes away.
        tabIndex={-1}
        style={{ ...style, '--ui-item-size': itemSize } as React.CSSProperties}
        data-slot="collection-grid"
        data-layout={layout}
        data-fill={fill ? '' : undefined}
        data-loading={loading ? '' : undefined}
        data-empty={isEmpty && !loading ? '' : undefined}
      >
        {/* No parts, but all in one element with their own keys. */}
        {parts.flatMap((part) =>
          part.kind === 'lines'
            ? part.indexes.flatMap(drawRow)
            : [
                <div key={`space:${part.id}`} {...cellProps} aria-hidden="true">
                  <div data-slot="collection-grid-space" style={{ height: part.size }} />
                </div>,
              ],
        )}
        {isEmpty && loading
          ? loadingItems.map((one) => (
              <div key={`loading:${one}`} {...cellProps}>
                <div data-slot="collection-grid-item" aria-hidden="true">
                  <div data-slot="collection-grid-media">
                    <Skeleton shape="block" />
                  </div>
                </div>
              </div>
            ))
          : null}
        {isEmpty && !loading ? (
          <div key="empty:" role="row">
            <div role="gridcell" data-slot="collection-grid-empty">
              {empty ?? <EmptyState size="sm" title={strings.noRows} />}
            </div>
          </div>
        ) : null}
        {more && !isEmpty ? (
          <div key="more:" role="row">
            <div role="gridcell" data-slot="collection-grid-more" data-loading={more === 'loading' ? '' : undefined}>
              <MoreButton state={more} onMore={onMore} onFocusLost={() => moveTo(things.length - 1)} />
            </div>
          </div>
        ) : null}
        {drawing.isDrawing ? (
          <div key="box:" {...cellProps} aria-hidden="true">
            <div ref={drawing.box} data-slot="collection-grid-box" />
          </div>
        ) : null}
      </div>
      {hasBoxes ? (
        <span id={selectId} hidden>
          {strings.selectRow}
        </span>
      ) : null}
      <SelectionStatus
        quiet={!hasBoxes}
        selection={canChoose ? selection : nothing}
        total={total ?? keys.length}
        isInView={choice.share === 'all'}
        loading={loading}
      />
    </>
  );
}

const itemsOf = (row: GridRow<unknown> | undefined): number[] =>
  row?.kind === 'items' ? Array.from({ length: row.end - row.start }, (_, at) => row.start + at) : [];

function GroupRow({
  row,
  line,
  measure,
  children,
}: {
  row: number;
  line: number;
  measure: (element: HTMLElement | null) => void;
  children: React.ReactNode;
}): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => measure(ref.current), [measure, row]);
  return (
    <div ref={ref} role="row" aria-rowindex={line + 1} data-slot="collection-grid-group" data-index={row}>
      <div role="gridcell">{children}</div>
    </div>
  );
}

function ItemName({ children: name }: { children: string }): React.ReactElement {
  const { start, end } = cutName(name);
  if (!end) return <>{name}</>;
  return (
    <>
      <bdi data-slot="collection-grid-name" title={name} aria-hidden="true">
        <span>{start}</span>
        <span>{end}</span>
      </bdi>
      {/* A browser reads two boxes as two words. */}
      <span data-visually-hidden="">{name}</span>
    </>
  );
}

function GridItem({
  itemKey,
  row,
  line,
  isFirst,
  isActive,
  register,
  measure,
  name,
  content: { media, title = name, description, actions },
  groupId,
  selectId,
  disabled,
  isChosen,
  isPressable,
  onToggleChosen,
  onPress,
  onDoublePress,
  editor,
}: {
  itemKey: string;
  row: number;
  /** Its place among all items and the names of the groups. */
  line: number;
  /** It stands for the height of its row. */
  isFirst: boolean;
  isActive: boolean;
  register: (key: string, element: HTMLElement | null) => void;
  measure: (element: HTMLElement | null) => void;
  name: string;
  content: CollectionGridItemContent;
  /** Of the group that starts with it, or where people came in with it. */
  groupId: string | undefined;
  /** Of the word "Select", which is in the page once. */
  selectId: string;
  disabled: boolean;
  isChosen: boolean | undefined;
  isPressable: boolean;
  onToggleChosen: ((extend: boolean) => void) | undefined;
  onPress: (event: React.MouseEvent) => void;
  onDoublePress: () => void;
  editor: React.ReactNode;
}): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const extend = React.useRef(false);
  React.useLayoutEffect(() => {
    register(itemKey, ref.current);
    return () => register(itemKey, null);
  }, [itemKey, register]);
  React.useLayoutEffect(() => {
    if (isFirst) measure(ref.current);
  }, [isFirst, measure, row]);
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- `useLineFocus` hears the keys of all items.
    <div
      ref={ref}
      role="row"
      tabIndex={isActive ? 0 : -1}
      aria-rowindex={line + 1}
      aria-describedby={groupId}
      aria-selected={disabled ? undefined : isChosen}
      aria-disabled={disabled || undefined}
      data-slot="collection-grid-item"
      data-index={row}
      data-selected={isChosen ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-pressable={isPressable && !disabled ? '' : undefined}
      data-renaming={editor ? '' : undefined}
      onClick={(event) => isPressOn(event.currentTarget, event) && onPress(event)}
      onDoubleClick={(event) => isPressOn(event.currentTarget, event) && onDoublePress()}
    >
      {onToggleChosen ? (
        <div role="gridcell" data-slot="collection-grid-select">
          <Checkbox
            size="sm"
            aria-labelledby={`${selectId} ${id}-title`}
            disabled={disabled}
            checked={isChosen}
            onClickCapture={(event) => {
              extend.current = event.shiftKey;
            }}
            onCheckedChange={() => onToggleChosen(extend.current)}
          />
        </div>
      ) : null}
      <div role="gridcell">
        <div data-slot="collection-grid-media">{media}</div>
        <div id={`${id}-title`} data-slot="collection-grid-title">
          {editor ?? (typeof title === 'string' ? <ItemName>{title}</ItemName> : title)}
        </div>
        {hasContent(description) ? <div data-slot="collection-grid-description">{description}</div> : null}
      </div>
      {hasContent(actions) ? (
        <div role="gridcell" data-slot="collection-grid-actions">
          <ControlSizeProvider size="sm">{actions}</ControlSizeProvider>
        </div>
      ) : null}
    </div>
  );
}
