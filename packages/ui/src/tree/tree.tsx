'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Rows of a table cannot have the layout that these have. */

import { mergeProps } from '@base-ui/react/merge-props';
import * as React from 'react';
import { Button } from '../button/button';
import { DragHandle, stepOfKey, useMoved } from '../core/drag-handle';
import { hasContent } from '../core/has-content';
import { firstChosen, hasId, type IdSet, nothing, withIds } from '../core/id-set';
import { makeLines, type RowLine } from '../core/lines';
import { type MoveStep, treeTarget, type TreeTarget, treeTargetAfterStep } from '../core/order';
import { isPressOn } from '../core/pressed-line';
import { SelectionStatus } from '../core/selection-status';
import { isInChoice, useChoice } from '../core/use-choice';
import { useControlled } from '../core/use-controlled';
import { dragProps, useDragLines } from '../core/use-drag-lines';
import { useLineFocus } from '../core/use-line-focus';
import { useOwnElement } from '../core/use-own-element';
import { useVirtualLines } from '../core/use-virtual-lines';
import { useDesign } from '../design/provider';
import { useResolvedTokens } from '../design/use-resolved-tokens';
import { EmptyState } from '../empty-state/empty-state';
import { Icon } from '../icons/icon';
import { MenuItem, MenuSub } from '../menu/menu';
import type { treeSpec } from './tree.spec';
import { useBranches } from './use-branches';

/** What a row shows. */
export interface TreeItemContent {
  icon?: React.ReactNode;
  title: React.ReactNode;
  /** A short fact at the end, such as a count. */
  meta?: React.ReactNode;
  /** `IconButton`s. The same actions must also be somewhere that people find without a pointer. */
  actions?: React.ReactNode;
}

export interface TreeMove<Item> {
  item: Item;
  /** The branch that it goes into. `null` is the top. */
  parent: Item | null;
  /** Its place among what is in that branch, from 0, without the item itself. */
  index: number;
}

export interface TreeProps<Item> extends Omit<React.ComponentProps<'div'>, 'aria-label' | 'children'> {
  /** What is in it. Screen readers say it. */
  label: string;
  items: readonly Item[];
  /** Unique in the whole tree. */
  getKey: (item: Item) => string;
  /** What people type to go to it, and what they hear after a move. */
  getName: (item: Item) => string;
  renderItem: (item: Item) => TreeItemContent;
  /** `null` or an empty list: it has none. `undefined`: not known yet, see `loadChildren`. */
  getChildren: (item: Item) => readonly Item[] | null | undefined;
  /** Whether it is a branch, when its children are not known or there are none. Then others can go into it too. */
  canOpen?: (item: Item) => boolean;
  /** Asked once, when people open a branch without known children. When it fails they can ask again. */
  loadChildren?: (item: Item, signal: AbortSignal) => Promise<readonly Item[]>;
  open?: IdSet;
  defaultOpen?: IdSet;
  onOpenChange?: (open: IdSet) => void;
  selectionMode?: 'multiple' | 'none' | 'single';
  selection?: IdSet;
  defaultSelection?: IdSet;
  onSelectionChange?: (selection: IdSet) => void;
  /** Enter, or a press on the row. Without it that opens the branch. */
  onItemPress?: (item: Item) => void;
  /** The key of the one that is open beside the tree. */
  current?: string | null;
  isDisabled?: (item: Item) => boolean;
  /** People can move things: with the pointer, in the menu "Move", and with Alt and the arrow keys. */
  onMove?: (move: TreeMove<Item>) => void;
  /** `false` for a place where this one cannot go. */
  canMove?: (move: TreeMove<Item>) => boolean;
  variant?: (typeof treeSpec.axes.variant)[number];
  /** The tree takes the height of its place. Without it, it is as high as its rows, up to the height of the window. */
  fill?: boolean;
  /** An `EmptyState` that says why there is nothing. */
  empty?: React.ReactNode;
}

const steps: readonly MoveStep[] = ['up', 'down', 'out'];
/** More branches than this in a menu are no help. Then people drag, or go step by step. */
const mostBranches = 50;
/** So long people hold something over a closed branch before it opens, in milliseconds. */
const holdToOpen = 700;

/**
 * Things in things: files in folders, pages below pages. Right opens a branch and Left closes it. For two levels that stay
 * open use `Sidebar`, and for rows with columns the `getChildren` of `DataTable`.
 */
export function Tree<Item>({
  label,
  items,
  getKey,
  getName,
  renderItem,
  getChildren,
  canOpen,
  loadChildren,
  open: openProp,
  defaultOpen = nothing,
  onOpenChange,
  selectionMode = 'none',
  selection: selectionProp,
  defaultSelection = nothing,
  onSelectionChange,
  onItemPress,
  current,
  isDisabled,
  onMove,
  canMove,
  variant = 'plain',
  fill = false,
  empty,
  ref,
  ...props
}: TreeProps<Item>): React.ReactElement {
  const { direction, strings } = useDesign();
  const [root, setRoot] = useOwnElement(ref);
  const [open, setOpen] = useControlled(openProp, defaultOpen, onOpenChange);
  const branches = useBranches({ getKey, getChildren, loadChildren });
  const { childrenOf } = branches;
  const lines = React.useMemo(
    () =>
      makeLines<Item>({ rows: items, getKey, getChildren: childrenOf, canOpen, open }).filter(
        (line): line is RowLine<Item> => line.kind === 'row',
      ),
    [items, getKey, childrenOf, canOpen, open],
  );
  const { ask } = branches;
  // Also for branches that are open from the start.
  React.useEffect(() => {
    for (const { row, isOpen } of lines) if (isOpen) ask(row);
  }, [lines, ask]);

  const [selection, setSelection] = useControlled(selectionProp, defaultSelection, onSelectionChange);
  const canChoose = selectionMode !== 'none';
  const isOff = (item: Item): boolean => isDisabled?.(item) ?? false;
  const choice = useChoice(
    selection,
    setSelection,
    lines.filter(({ row }) => !isOff(row)).map(({ key }) => key),
    selectionMode === 'single' ? 'single' : 'multiple',
  );
  const toggleOpen = (key: string): void => setOpen(withIds(open, [key], !hasId(open, key)));
  const keyAt = React.useCallback((index: number): string => lines[index]?.key ?? '', [lines]);

  const moved = useMoved();
  const byKey = new Map(lines.map((line) => [line.key, line]));
  const isBranch = (key: string): boolean => {
    const line = byKey.get(key);
    return line !== undefined && (line.canOpen || (canOpen?.(line.row) ?? false));
  };
  /** The move, and how many others are there. `undefined` when it cannot go there. */
  const moveTo = (
    key: string,
    target: TreeTarget | undefined,
  ): { move: TreeMove<Item>; others: number } | undefined => {
    const item = byKey.get(key)?.row;
    if (!target || item === undefined || isOff(item)) return undefined;
    const branch = target.parent === undefined ? undefined : byKey.get(target.parent);
    // What is in a closed branch has no lines, and the item goes behind it.
    const hidden = branch && !branch.isOpen ? (childrenOf(branch.row) ?? []) : [];
    const behind = hidden.filter((one) => getKey(one) !== key).length;
    const move = { item, parent: branch?.row ?? null, index: target.index + behind };
    if (!(canMove?.(move) ?? true)) return undefined;
    return { move, others: behind + lines.filter((one) => one.parent === target.parent && one.key !== key).length };
  };
  const move = (key: string, target: TreeTarget | undefined): void => {
    const wanted = moveTo(key, target);
    if (!wanted || !target) return;
    // Or it would seem to be gone.
    if (target.parent !== undefined && !hasId(open, target.parent)) setOpen(withIds(open, [target.parent], true));
    onMove?.(wanted.move);
    moved.say(getName(wanted.move.item), wanted.move.index + 1, wanted.others + 1);
  };
  const { drag, makeDraggable, addLine } = useDragLines({
    root,
    direction,
    canGoInside: isBranch,
    canDrop: (key, place) => moveTo(key, treeTarget(lines, key, place)) !== undefined,
    onDrop: (key, place) => move(key, treeTarget(lines, key, place)),
  });
  /** At the end of a branch the keys go on beside it. */
  const targetOfKeys = (line: RowLine<Item>, step: MoveStep): TreeTarget | undefined => {
    const target = treeTargetAfterStep(lines, line.key, step, isBranch);
    if (target || line.parent === undefined) return target;
    return treeTarget(lines, line.key, { key: line.parent, side: step === 'up' ? 'before' : 'after' });
  };

  const held = drag?.place?.side === 'inside' ? drag.place.key : undefined;
  const openHeld = React.useEffectEvent((key: string) => {
    if (byKey.get(key)?.canOpen && !hasId(open, key)) toggleOpen(key);
  });
  React.useEffect(() => {
    if (held === undefined) return;
    const timer = setTimeout(() => openHeld(held), holdToOpen);
    return () => clearTimeout(timer);
  }, [held]);

  const press = (line: RowLine<Item>): void => {
    if (isOff(line.row)) return;
    if (onItemPress) onItemPress(line.row);
    else if (line.canOpen) toggleOpen(line.key);
  };
  const {
    place,
    moveTo: focusOn,
    register,
    handlers,
  } = useLineFocus({
    count: lines.length,
    keyAt,
    direction,
    scroller: root,
    startsAt: canChoose ? firstChosen(selection, lines.length, keyAt) : undefined,
    thingAt: (index) => {
      const line = lines[index];
      return line && !isOff(line.row) ? line.row : undefined;
    },
    textAt: (index) => {
      const line = lines[index];
      return line && getName(line.row);
    },
    onKey: (event, { index }) => {
      const line = lines[index];
      if (!line) return false;
      const step = onMove ? stepOfKey(event, 'vertical', direction) : undefined;
      if (step) {
        move(line.key, targetOfKeys(line, step));
        return true;
      }
      const { key } = event;
      if (event.ctrlKey || event.metaKey || event.altKey) {
        // In a `QuickLook` the space bar alone opens the preview, and this still chooses.
        if (key === ' ' && canChoose && !event.altKey) {
          if (!isOff(line.row)) choice.choose(line.key, event.shiftKey ? 'range' : 'toggle');
          return true;
        }
        if (selectionMode !== 'multiple' || event.altKey || key.toLowerCase() !== 'a') return false;
        if (choice.share !== 'all') choice.chooseShown();
        return true;
      }
      const opens = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const closes = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      if (key === opens) {
        if (line.canOpen && !line.isOpen) toggleOpen(line.key);
        else if (line.isOpen && lines[index + 1]?.parent === line.key) focusOn(index + 1);
        return true;
      }
      if (key === closes) {
        const parent = lines.findIndex((one) => one.key === line.parent);
        if (line.isOpen) toggleOpen(line.key);
        else if (parent !== -1) focusOn(parent);
        return true;
      }
      if (key === ' ') {
        if (!canChoose) press(line);
        else if (!isOff(line.row)) choice.choose(line.key, event.shiftKey ? 'range' : 'toggle');
        return true;
      }
      if (key !== 'Enter') return false;
      press(line);
      return true;
    },
    onMove: (index, { extend }) => {
      const line = lines[index];
      if (!canChoose || !line) return;
      if (!isOff(line.row)) choice.choose(line.key, extend ? 'range' : 'replace', keyAt(place.index));
      // The range goes over it.
      else if (extend) choice.startAt(keyAt(place.index), true);
    },
  });

  const row = useResolvedTokens(['row'])?.row ?? 32;
  const dragged = drag ? lines.findIndex(({ key }) => key === drag.key) : -1;
  const { parts, measure, isVirtual } = useVirtualLines({
    count: lines.length,
    keyAt,
    scroller: root,
    estimate: row,
    // The browser ends a drag when the thing that is dragged leaves the page.
    keep: [place.index, dragged],
  });

  const drawLine = (index: number): React.ReactElement | null => {
    const line = lines[index];
    if (!line) return null;
    const { key } = line;
    const isFree = onMove !== undefined && !isOff(line.row);
    return (
      <TreeLine
        key={key}
        line={line}
        index={index}
        isActive={place.index === index}
        content={renderItem(line.row)}
        state={branches.stateOf(key)}
        isChosen={canChoose ? isInChoice(selection, key, isOff(line.row)) : undefined}
        isCurrent={key === current}
        isPressable={canChoose || onItemPress !== undefined || line.canOpen}
        disabled={isOff(line.row)}
        drag={dragProps(drag, key)}
        register={register}
        measure={measure}
        addLine={addLine}
        makeDraggable={isFree ? makeDraggable : undefined}
        onToggle={() => toggleOpen(key)}
        onRetry={() => branches.retry(line.row)}
        onPress={(event) => {
          focusOn(index);
          if (isOff(line.row)) return;
          const extend = event.shiftKey;
          const toggle = event.ctrlKey || event.metaKey;
          if (canChoose) choice.choose(key, extend ? 'range' : toggle ? 'toggle' : 'replace', keyAt(place.index));
          if (!extend && !toggle) press(line);
        }}
        handle={
          isFree ? (
            <DragHandle
              slot="tree-handle"
              name={getName(line.row)}
              steps={steps}
              canMove={(step) => moveTo(key, treeTargetAfterStep(lines, key, step, isBranch)) !== undefined}
              onMove={(step) => move(key, treeTargetAfterStep(lines, key, step, isBranch))}
            >
              <BranchMenu
                find={() =>
                  lines
                    .filter((one) => isBranch(one.key) && one.key !== line.parent)
                    .map((one) => ({ one, target: treeTarget(lines, key, { key: one.key, side: 'inside' }) }))
                    .filter(({ target }) => moveTo(key, target) !== undefined)
                    .slice(0, mostBranches)
                    .map(({ one, target }) => ({
                      key: one.key,
                      name: getName(one.row),
                      onMove: () => move(key, target),
                    }))
                }
              />
            </DragHandle>
          ) : null
        }
      />
    );
  };

  return (
    <>
      <div
        {...mergeProps<'div'>(handlers, props)}
        ref={setRoot}
        role="treegrid"
        aria-label={label}
        aria-rowcount={lines.length}
        aria-multiselectable={selectionMode === 'multiple' || undefined}
        // Gets the focus when the last row goes away.
        tabIndex={-1}
        data-slot="tree"
        data-variant={variant}
        data-fill={fill ? '' : undefined}
        data-empty={lines.length === 0 ? '' : undefined}
      >
        {parts.map((part) =>
          part.kind === 'space' ? (
            <div key={part.id} role="presentation" aria-hidden="true">
              <div data-slot="tree-space" style={{ height: part.size }} />
            </div>
          ) : (
            <div key={part.id} role={isVirtual ? 'rowgroup' : 'presentation'}>
              {part.indexes.map(drawLine)}
            </div>
          ),
        )}
        {lines.length === 0 ? (
          <div role="row">
            <div role="gridcell" data-slot="tree-empty">
              {empty ?? <EmptyState size="sm" title={strings.noRows} />}
            </div>
          </div>
        ) : null}
      </div>
      {selectionMode === 'multiple' ? (
        <SelectionStatus
          quiet
          selection={selection}
          total={lines.length}
          isInView={choice.share === 'all'}
          loading={false}
        />
      ) : null}
      {moved.region}
    </>
  );
}

/** The branches that something can go into. A part of its own, because it is only drawn when the menu is open. */
function BranchMenu({
  find,
}: {
  find: () => readonly { key: string; name: string; onMove: () => void }[];
}): React.ReactElement | null {
  const { strings } = useDesign();
  const branches = find();
  if (branches.length === 0) return null;
  return (
    <MenuSub label={strings.moveInside}>
      {branches.map(({ key, name, onMove }) => (
        <MenuItem key={key} onClick={onMove}>
          {name}
        </MenuItem>
      ))}
    </MenuSub>
  );
}

interface TreeLineProps<Item> {
  line: RowLine<Item>;
  index: number;
  isActive: boolean;
  content: TreeItemContent;
  state: 'failed' | 'loading' | undefined;
  isChosen: boolean | undefined;
  isCurrent: boolean;
  isPressable: boolean;
  disabled: boolean;
  drag: ReturnType<typeof dragProps>;
  register: (key: string, element: HTMLElement | null) => void;
  measure: (element: HTMLElement | null) => void;
  addLine: (key: string, element: HTMLElement) => () => void;
  makeDraggable: ((key: string, element: HTMLElement) => () => void) | undefined;
  onToggle: () => void;
  onRetry: () => void;
  onPress: (event: React.MouseEvent) => void;
  handle: React.ReactNode;
}

function TreeLine<Item>({
  line: { key, depth, level, canOpen, isOpen, place, setSize },
  index,
  isActive,
  content: { icon, title, meta, actions },
  state,
  isChosen,
  isCurrent,
  isPressable,
  disabled,
  drag,
  register,
  measure,
  addLine,
  makeDraggable,
  onToggle,
  onRetry,
  onPress,
  handle,
}: TreeLineProps<Item>): React.ReactElement {
  const { strings } = useDesign();
  const id = React.useId();
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    register(key, ref.current);
    measure(ref.current);
    return () => register(key, null);
  }, [key, register, measure]);
  React.useEffect(() => (ref.current ? addLine(key, ref.current) : undefined), [key, addLine]);
  React.useEffect(() => (ref.current ? makeDraggable?.(key, ref.current) : undefined), [key, makeDraggable]);
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- `useLineFocus` hears the keys of all rows.
    <div
      ref={ref}
      role="row"
      tabIndex={isActive ? 0 : -1}
      aria-rowindex={index + 1}
      aria-level={level}
      aria-posinset={place}
      aria-setsize={setSize}
      aria-expanded={canOpen ? isOpen : undefined}
      aria-selected={disabled ? undefined : isChosen}
      aria-current={isCurrent || undefined}
      aria-disabled={disabled || undefined}
      aria-busy={state === 'loading' || undefined}
      data-slot="tree-item"
      data-index={index}
      data-open={isOpen ? '' : undefined}
      data-selected={isChosen ? '' : undefined}
      data-current={isCurrent ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      data-loading={state === 'loading' ? '' : undefined}
      data-pressable={isPressable && !disabled ? '' : undefined}
      {...drag}
      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
      onClick={(event) => isPressOn(event.currentTarget, event) && onPress(event)}
    >
      <div role="gridcell">
        {Array.from({ length: depth }, (_, step) => (
          <span key={step} data-slot="tree-indent" aria-hidden="true" />
        ))}
        {canOpen ? (
          <button
            type="button"
            id={`${id}-toggle`}
            aria-label={strings.expand}
            aria-labelledby={`${id}-toggle ${id}-title`}
            aria-expanded={isOpen}
            data-slot="tree-toggle"
            data-open={isOpen ? '' : undefined}
            onClick={onToggle}
          >
            <Icon name={state === 'loading' ? 'spinner' : 'disclosure'} />
          </button>
        ) : (
          // Room as wide as the button. It is no level, so a design draws no line in it.
          <span aria-hidden="true" />
        )}
        {icon ? (
          <span data-slot="tree-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span id={`${id}-title`} data-slot="tree-title">
          {title}
        </span>
        {state === 'failed' ? (
          <span role="alert" data-slot="tree-problem">
            {strings.loadFailed}
            <Button size="xs" variant="ghost" onClick={onRetry}>
              {strings.retry}
            </Button>
          </span>
        ) : null}
        {hasContent(meta) || actions || handle ? (
          <span data-slot="tree-end">
            {hasContent(meta) ? <span data-slot="tree-meta">{meta}</span> : null}
            {actions ? <span data-slot="tree-actions">{actions}</span> : null}
            {handle}
          </span>
        ) : null}
      </div>
    </div>
  );
}
