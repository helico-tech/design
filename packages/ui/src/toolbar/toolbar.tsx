'use client';

import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar';
import * as React from 'react';
import { Button, type ButtonTone } from '../button/button';
import { type ControlSize, ControlSizeProvider, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { RoomContext, useRoom } from '../core/room';
import { useDesign } from '../design/provider';
import type { ToolbarDisplay } from '../design/shell-layout';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Menu, MenuCheckboxItem, MenuGroup, MenuItem, MenuSeparator } from '../menu/menu';
import { fitToolbar, resetToolbar } from './fit-toolbar';
import {
  createToolbarActions,
  type ToolbarAction,
  type ToolbarActions,
  ToolbarContext,
  ToolbarDisplayContext,
  ToolbarGroupContext,
} from './toolbar-context';

export type { ToolbarDisplay } from '../design/shell-layout';

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

/**
 * What gets the focus when the thing that has it goes away: the menu when an action moves into it, and an action when the
 * menu is not needed any more. `null` when the focus can stay where it is.
 */
function nextFocus(
  root: HTMLElement,
  actions: ToolbarActions,
  before: readonly string[],
  next: readonly string[],
): string | null {
  const focused = document.activeElement;
  const id = root.contains(focused) ? (focused?.getAttribute('data-action') ?? '') : '';
  if (next.includes(id)) return '[data-overflow-menu]';
  const menu = root.querySelector('[data-overflow-menu]');
  if (next.length > 0 || !menu || !(menu === focused || menu.getAttribute('aria-expanded') === 'true')) return null;
  const back = before.find((one) => actions.get(one)?.pressed) ?? before[0];
  return back === undefined ? null : `[data-action="${CSS.escape(back)}"]`;
}

/** The ids of the actions that do not fit now. */
function useHiddenActions(root: HTMLElement | null, actions: ToolbarActions): readonly string[] {
  const room = React.useContext(RoomContext);
  const [hidden, setHidden] = React.useState<readonly string[]>([]);
  // What was found last. The state is a step behind when it is measured twice before React draws.
  const found = React.useRef(hidden);
  const toFocus = React.useRef<string | null>(null);
  const measure = useRoom(root, {
    reset: resetToolbar,
    fit: (element) => {
      const next = fitToolbar(element, actions, room);
      if (sameIds(found.current, next)) return;
      toFocus.current ??= nextFocus(element, actions, found.current, next);
      found.current = next;
      setHidden(next);
    },
  });

  // After React has drawn it: the menu is another element while people can use it.
  React.useLayoutEffect(() => {
    if (toFocus.current === null) return;
    root?.querySelector<HTMLElement>(toFocus.current)?.focus({ preventScroll: true });
    toFocus.current = null;
  }, [root, hidden]);

  // A part of the app inside the toolbar can add or rename an action by itself.
  React.useLayoutEffect(() => {
    let layoutKey = actions.layoutKey();
    return actions.subscribe(() => {
      const next = actions.layoutKey();
      if (next === layoutKey) return;
      layoutKey = next;
      queueMicrotask(() => measure.current());
    });
  }, [actions, measure]);
  return hidden;
}

export interface ToolbarProps extends Omit<React.ComponentProps<typeof BaseToolbar.Root>, 'render'> {
  /** What the group of controls is about, for screen readers. */
  label: string;
  /** Leave it out to follow the container. */
  display?: ToolbarDisplay;
  /** Leave it out to follow the container. */
  size?: ControlSize;
  /**
   * `ToolbarButton`, `ToolbarGroup`, `ToolbarSeparator` and `Select`. These share one tab stop. Do not put a plain `Button`
   * in it: arrow keys skip it, and it cannot move into the menu.
   */
  children?: React.ReactNode;
}

/**
 * A row of related actions with one tab stop. Arrow keys move inside it. Actions that do not fit go into a menu "More" at
 * the end, the `primary` one last.
 */
export function Toolbar({ label, display, size, children, ref, ...props }: ToolbarProps): React.ReactElement {
  const containerDisplay = React.useContext(ToolbarDisplayContext);
  const controlSize = useControlSize(size);
  const activeDisplay = display ?? containerDisplay;
  const [root, setRoot] = React.useState<HTMLElement | null>(null);
  const [actions] = React.useState(createToolbarActions);
  const hidden = useHiddenActions(root, actions);
  const context = React.useMemo(() => ({ actions, hidden }), [actions, hidden]);
  return (
    <ToolbarDisplayContext value={activeDisplay}>
      <ControlSizeProvider size={controlSize}>
        <ToolbarContext value={context}>
          <BaseToolbar.Root
            {...props}
            ref={(element) => {
              setRoot(element);
              if (typeof ref === 'function') return ref(element);
              if (ref) ref.current = element;
            }}
            aria-label={label}
            data-slot="toolbar"
            data-display={activeDisplay}
          >
            {children}
            <MoreButton actions={actions} hidden={hidden} display={activeDisplay} />
          </BaseToolbar.Root>
        </ToolbarContext>
      </ControlSizeProvider>
    </ToolbarDisplayContext>
  );
}

/** Always there, because the toolbar must know its width. Only a stop for the keyboard while it is needed. */
function MoreButton({
  actions,
  hidden,
  display,
}: {
  actions: ToolbarActions;
  hidden: readonly string[];
  display: ToolbarDisplay;
}): React.ReactElement {
  const { strings } = useDesign();
  const needed = hidden.length > 0;
  const button = (
    <IconButton
      label={strings.more}
      icon={<Icon name="overflow" />}
      variant={display === 'label' ? 'secondary' : 'ghost'}
      data-overflow-menu=""
      data-overflow={needed ? undefined : ''}
    />
  );
  if (!needed) return button;
  return (
    <Menu align="end" trigger={<BaseToolbar.Button render={button} />}>
      <MoreItems actions={actions} hidden={hidden} />
    </Menu>
  );
}

function MoreItems({ actions, hidden }: { actions: ToolbarActions; hidden: readonly string[] }): React.ReactElement[] {
  React.useSyncExternalStore(actions.subscribe, actions.version, actions.version);
  const groups: { name: string | undefined; rows: [id: string, action: ToolbarAction][] }[] = [];
  for (const id of hidden) {
    const action = actions.get(id);
    if (!action) continue;
    const last = groups.at(-1);
    if (last && last.name === action.group) last.rows.push([id, action]);
    else groups.push({ name: action.group, rows: [[id, action]] });
  }
  return groups.map(({ name, rows }, index) => {
    const items = rows.map(([id, { name: label, pressed, ...action }]) => {
      const props = { ...action, children: label };
      if (pressed === undefined) return <MenuItem key={id} {...props} />;
      return <MenuCheckboxItem key={id} {...props} checked={pressed} />;
    });
    const [first] = rows;
    return (
      <React.Fragment key={first?.[0]}>
        {index > 0 ? <MenuSeparator /> : null}
        {name === undefined ? items : <MenuGroup label={name}>{items}</MenuGroup>}
      </React.Fragment>
    );
  });
}

export interface ToolbarButtonProps {
  /** The name of the action. It is the text, or the tooltip when the toolbar shows icons. */
  children: string;
  icon?: React.ReactNode;
  /** Also runs when the action was chosen in the menu of a toolbar that has no room for it. */
  onClick?: (event: React.MouseEvent) => void;
  /** For the one main action. It has a look of its own in most designs, and it is the last one to go into the menu. */
  primary?: boolean;
  tone?: ButtonTone;
  /** Makes it a toggle. */
  pressed?: boolean;
  disabled?: boolean;
  loading?: boolean;
  shortcut?: string;
  /** Forces a look for screenshots: `hover`, `active` or `focus`. */
  'data-look'?: string;
}

/** An action in a toolbar. The design decides whether people see its icon or its name, so give both. */
export function ToolbarButton({
  children,
  icon,
  onClick,
  primary = false,
  tone,
  pressed,
  shortcut,
  loading,
  disabled,
  'data-look': look,
}: ToolbarButtonProps): React.ReactElement {
  const display = React.useContext(ToolbarDisplayContext);
  const toolbar = React.useContext(ToolbarContext);
  const group = React.useContext(ToolbarGroupContext);
  const id = React.useId();
  // Not only the button: its row in the menu "More" must know it too.
  const off = useDisabled(disabled);
  const blocked = off || Boolean(loading);
  const hidden = toolbar?.hidden.includes(id) ?? false;

  const actions = toolbar?.actions;
  React.useLayoutEffect(() => {
    actions?.set(id, { name: children, primary, icon, tone, pressed, disabled: blocked, shortcut, group, onClick });
  }, [actions, id, children, primary, icon, tone, pressed, blocked, shortcut, group, onClick]);
  React.useLayoutEffect(() => () => actions?.set(id, null), [actions, id]);

  const words = display === 'label' || (display === 'primaryLabel' && primary);
  const quiet = display === 'label' ? 'secondary' : 'ghost';
  const variant = primary ? 'primary' : quiet;
  const button =
    icon && !words ? (
      <IconButton
        label={children}
        icon={icon}
        variant={variant}
        tone={tone}
        pressed={pressed}
        shortcut={shortcut}
        loading={loading}
        disabled={off}
        data-action={id}
        data-overflow={hidden ? '' : undefined}
      />
    ) : (
      <Button
        variant={variant}
        tone={tone}
        icon={icon}
        loading={loading}
        disabled={off}
        aria-pressed={pressed}
        data-pressed={pressed ? '' : undefined}
        data-action={id}
        data-overflow={hidden ? '' : undefined}
      >
        {children}
      </Button>
    );
  // It stays in the page to be measured. Outside of Base UI, so that arrow keys do not stop at it.
  if (hidden) return button;
  return <BaseToolbar.Button data-look={look} disabled={blocked} onClick={onClick} render={button} />;
}

export interface ToolbarGroupProps extends Omit<React.ComponentProps<typeof BaseToolbar.Group>, 'render'> {
  label: string;
}

/** Actions that belong together, such as alignment. */
export function ToolbarGroup({ label, ...props }: ToolbarGroupProps): React.ReactElement {
  return (
    <ToolbarGroupContext value={label}>
      <BaseToolbar.Group {...props} aria-label={label} data-slot="toolbar-group" />
    </ToolbarGroupContext>
  );
}

export function ToolbarSeparator(): React.ReactElement {
  return <BaseToolbar.Separator data-slot="toolbar-separator" />;
}
