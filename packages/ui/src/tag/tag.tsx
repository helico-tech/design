'use client';

import type * as React from 'react';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { fill } from '../core/locale';
import { useDesign } from '../design/provider';
import type { CategoryName } from '../design/tokens';
import { Icon } from '../icons/icon';

const nextStop = '[data-slot="tag-remove"]:not([disabled]), [data-slot="tag-button"]:not([disabled])';

/**
 * After a tag is gone the focus would be nowhere. It goes to the same button of the tag that takes its place, else of the
 * one before it, else to the group.
 */
function keepFocus(tag: HTMLElement): void {
  const group = tag.closest<HTMLElement>('[data-slot="tag-group"]');
  if (!group?.contains(document.activeElement)) return;
  const tags = [...group.querySelectorAll<HTMLElement>('[data-slot="tag"]')];
  const place = tags.indexOf(tag);
  requestAnimationFrame(() => {
    // The app may have said no.
    if (tag.isConnected) return;
    const left = [...group.querySelectorAll<HTMLElement>('[data-slot="tag"]')];
    const next = left[Math.min(place, left.length - 1)];
    (next?.querySelector<HTMLElement>(nextStop) ?? group).focus();
  });
}

export interface TagProps extends Omit<React.ComponentProps<'span'>, 'children' | 'color' | 'onClick'> {
  /** Plain text, because the cross says it too: "Remove Sundholm". */
  children: string;
  /** A category. It says nothing by itself: the words must be enough. */
  color?: CategoryName;
  icon?: React.ReactNode;
  /** Adds a cross. Delete and Backspace do the same while the focus is on the tag. */
  onRemove?: () => void;
  /** Makes the words a button. */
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
  ...props
}: TagProps): React.ReactElement {
  const { strings } = useDesign();
  const choiceSize = useChoiceSize(size);
  const disabled = useDisabled(ownDisabled);
  const remove = (tag: HTMLElement): void => {
    keepFocus(tag);
    onRemove?.();
  };
  const words = (
    <>
      {color ? <span data-slot="tag-mark" /> : null}
      {icon ? <span data-slot="tag-icon">{icon}</span> : null}
      <span data-slot="tag-label">{children}</span>
    </>
  );
  return (
    // Only for the buttons in it.
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <span
      {...props}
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
        remove(event.currentTarget);
      }}
    >
      {onClick ? (
        <button
          type="button"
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
            const tag = event.currentTarget.parentElement;
            if (tag) remove(tag);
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
export function TagGroup({ label, ...props }: TagGroupProps): React.ReactElement {
  // Not a stop for Tab. It only takes the focus when the last tag is gone.
  // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
  return <div role="group" tabIndex={-1} {...props} aria-label={label} data-slot="tag-group" />;
}
