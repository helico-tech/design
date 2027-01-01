'use client';

import * as React from 'react';
import { useDesign } from '../design/provider';
import type { UiStrings } from '../design/strings';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Menu, MenuItem } from '../menu/menu';
import { fill } from './locale';
import type { MoveStep } from './order';

export interface DragHandleProps {
  /** The `data-slot` of the component that it is a part of. */
  slot: string;
  /** Of the thing that moves. */
  name: string;
  /** The words of a step in this direction. */
  orientation?: 'horizontal' | 'vertical';
  /** The steps of the menu. */
  steps: readonly MoveStep[];
  canMove: (step: MoveStep) => boolean;
  onMove: (step: MoveStep) => void;
  disabled?: boolean;
  /** More places to go to, such as the branches of a tree. */
  children?: React.ReactNode;
  ref?: React.Ref<HTMLSpanElement>;
}

const words: Record<'horizontal' | 'vertical', Record<MoveStep, keyof UiStrings>> = {
  vertical: { up: 'moveUp', down: 'moveDown', first: 'moveFirst', last: 'moveLast', in: 'moveInside', out: 'moveOut' },
  horizontal: {
    up: 'moveStart',
    down: 'moveEnd',
    first: 'moveFirst',
    last: 'moveLast',
    in: 'moveInside',
    out: 'moveOut',
  },
};

/** The menu is elsewhere in the page, and React still sends its events here. */
const isOnHandle = ({ target, currentTarget }: React.SyntheticEvent): boolean =>
  target instanceof Node && currentTarget.contains(target);

/** What people drag something by. A press opens a menu that does the same, for a keyboard, a voice and a hand that shakes. */
export function DragHandle({
  slot,
  name,
  orientation = 'vertical',
  steps,
  canMove,
  onMove,
  disabled,
  children,
  ref,
}: DragHandleProps): React.ReactElement {
  const { direction, strings } = useDesign();
  const [open, setOpen] = React.useState(false);
  // The menu wants to open when the button goes down. Here that can be the start of a drag, so it waits for the click. Not
  // `pointerdown`: Safari leaves it out of the first press after a drag.
  const press = React.useRef<{ wasOpen: boolean } | null>(null);
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- The button in it is the control.
    <span
      ref={ref}
      data-slot={slot}
      onMouseDownCapture={(event) => {
        if (isOnHandle(event)) press.current = { wasOpen: open };
      }}
      onClickCapture={(event) => {
        if (!isOnHandle(event)) return;
        if (press.current && !disabled) setOpen(!press.current.wasOpen);
        press.current = null;
      }}
      // Before the button hears it, which opens its menu with an arrow.
      onKeyDownCapture={(event) => {
        // A drag ends without a click.
        press.current = null;
        const step = stepOfKey(event, orientation, direction);
        if (!step || disabled || open) return;
        event.preventDefault();
        event.stopPropagation();
        if (canMove(step)) onMove(step);
      }}
    >
      <Menu
        open={open}
        onOpenChange={(next) => {
          if (!next || !press.current) setOpen(next);
        }}
        trigger={
          <IconButton
            label={fill(strings.moveName, { name })}
            icon={<Icon name="drag" />}
            size="xs"
            tooltip={false}
            disabled={disabled}
          />
        }
      >
        <Steps orientation={orientation} steps={steps} canMove={canMove} onMove={onMove} />
        {children}
      </Menu>
    </span>
  );
}

/** Drawn only when the menu is open: to know whether each row of a long tree can move takes time. */
function Steps({
  orientation,
  steps,
  canMove,
  onMove,
}: Required<Pick<DragHandleProps, 'canMove' | 'onMove' | 'orientation' | 'steps'>>): React.ReactNode {
  const { strings } = useDesign();
  return steps.map((step) => (
    <MenuItem key={step} disabled={!canMove(step)} onClick={() => onMove(step)}>
      {strings[words[orientation][step]]}
    </MenuItem>
  ));
}

/** The step of Alt with an arrow key. These are the keys of editors and of lists in other apps. */
export function stepOfKey(
  { altKey, ctrlKey, metaKey, key }: React.KeyboardEvent,
  orientation: 'horizontal' | 'vertical',
  direction: 'ltr' | 'rtl',
): MoveStep | undefined {
  if (!altKey || ctrlKey || metaKey) return undefined;
  if (orientation === 'vertical') return key === 'ArrowUp' ? 'up' : key === 'ArrowDown' ? 'down' : undefined;
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return undefined;
  return (key === 'ArrowLeft') === (direction === 'ltr') ? 'up' : 'down';
}

/** Says where something went. The element is always there, or a screen reader does not hear the first words in it. */
export function useMoved(): { say: (name: string, place: number, count: number) => void; region: React.ReactElement } {
  const { strings } = useDesign();
  const [said, setSaid] = React.useState('');
  return {
    say: (name, place, count) => setSaid(fill(strings.moved, { name, place: String(place), count: String(count) })),
    region: (
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- An `output` belongs to a form.
      <span role="status" data-visually-hidden="status">
        {said}
      </span>
    ),
  };
}
