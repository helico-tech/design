'use client';

import * as React from 'react';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFocusAfterRemoval } from '../core/focus';
import { fill } from '../core/locale';
import { useDesign } from '../design/provider';
import type { CategoryName } from '../design/tokens';
import { Icon } from '../icons/icon';

/**
 * After a tag is gone the focus goes to the same button of the tag that takes its place, else of the one before it, else
 * to the group. Returns a ref for a part of the tag that is always there.
 */
function useNextTag(): React.RefObject<HTMLSpanElement | null> {
  const part = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const tag = part.current?.closest('[data-slot="tag"]');
    const group = tag?.closest<HTMLElement>('[data-slot="tag-group"]');
    if (!tag || !group) return;
    return () => {
      // The tag is still in the page here.
      const focused = document.activeElement;
      if (!focused || !tag.contains(focused)) return;
      const wanted = focused.getAttribute('data-slot');
      const place = [...group.querySelectorAll('[data-slot="tag"]')].indexOf(tag);
      queueMicrotask(() => {
        // In development React also does this once at the start.
        if (tag.isConnected || !group.isConnected) return;
        const left = [...group.querySelectorAll<HTMLElement>('[data-slot="tag"]')];
        const stops = left[Math.min(place, left.length - 1)]?.querySelectorAll<HTMLElement>('button:not([disabled])');
        const next = [...(stops ?? [])];
        (next.find((stop) => stop.dataset['slot'] === wanted) ?? next[0] ?? group).focus();
      });
    };
  }, []);
  return part;
}

export interface TagProps extends Omit<React.ComponentProps<'span'>, 'children' | 'color' | 'onClick'> {
  /** Plain text, because the cross says it too: "Remove Sundholm". */
  children: string;
  /** A category. It says nothing by itself: the words must be enough. */
  color?: CategoryName;
  icon?: React.ReactNode;
  /** Adds a cross. Delete and Backspace do the same while the focus is on the tag. */
  onRemove?: () => void;
  /** Makes the words a button. Then `aria-*` is about that button. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** Whether it is on, for a tag that people press to filter. Without `onClick` nobody hears it. */
  selected?: boolean;
  disabled?: boolean;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
}

/** A value that people give, filter by or take away. For a status that the app gives use `Badge`. */
export function Tag({
  children,
  color,
  icon,
  onRemove,
  onClick,
  selected,
  disabled: ownDisabled,
  size,
  onKeyDown,
  ref,
  ...props
}: TagProps): React.ReactElement {
  const { strings } = useDesign();
  const choiceSize = useChoiceSize(size);
  const disabled = useDisabled(ownDisabled);
  // The order matters: when a tag has taken the focus, there is nothing left to do.
  const label = useNextTag();
  const root = useFocusAfterRemoval(ref);
  // On the element around the button nobody would hear it.
  const [around, said]: Record<string, unknown>[] = [{}, {}];
  for (const [name, value] of Object.entries(props))
    (onClick && name.startsWith('aria-') ? said : around)![name] = value;
  const words = (
    <>
      {color ? <span data-slot="tag-mark" /> : null}
      {icon ? <span data-slot="tag-icon">{icon}</span> : null}
      <span ref={label} data-slot="tag-label">
        {children}
      </span>
    </>
  );
  return (
    // Only for the buttons in it.
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <span
      {...around}
      ref={root}
      data-slot="tag"
      data-size={choiceSize}
      data-color={color}
      data-selected={selected ? '' : undefined}
      data-disabled={disabled ? '' : undefined}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || !onRemove || disabled) return;
        if (event.key !== 'Delete' && event.key !== 'Backspace') return;
        event.preventDefault();
        // Who holds the key would lose them all.
        if (!event.repeat) onRemove();
      }}
    >
      {onClick ? (
        <button
          type="button"
          {...said}
          data-slot="tag-button"
          disabled={disabled}
          aria-pressed={selected}
          onClick={(event) => onClick(event)}
        >
          {words}
        </button>
      ) : (
        words
      )}
      {onRemove ? (
        <button
          type="button"
          data-slot="tag-remove"
          disabled={disabled}
          aria-label={fill(strings.remove, { name: children })}
          onClick={(event) => {
            // Safari gives it to what is around a button that people click, and then nobody knows which tag it was.
            event.currentTarget.focus();
            onRemove();
          }}
        >
          <Icon name="close" />
        </button>
      ) : null}
    </span>
  );
}

export interface TagGroupProps extends Omit<React.ComponentProps<'div'>, 'aria-label'> {
  /** What the tags are, for example "Filters". */
  label: string;
}

/** `Tag`s that belong together. They wrap, and the focus stays among them when one is removed. */
export function TagGroup({ label, ref, ...props }: TagGroupProps): React.ReactElement {
  const root = useFocusAfterRemoval(ref);
  // Not a stop for Tab. It only takes the focus when the last tag is gone.
  // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
  return <div role="group" tabIndex={-1} {...props} ref={root} aria-label={label} data-slot="tag-group" />;
}
