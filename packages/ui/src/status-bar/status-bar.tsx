'use client';

import { Button as BaseButton } from '@base-ui/react/button';
import type * as React from 'react';
import { hasContent } from '../core/has-content';
import type { StatusTone } from '../core/status';
import { useDesign } from '../design/provider';

export interface StatusBarProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Its name for screen readers. */
  label?: string;
  /** `StatusBarItem`s. The first ones are the last to go when there is no room. */
  start?: React.ReactNode;
  end?: React.ReactNode;
}

/**
 * A thin line of facts below the content: how many there are, what is chosen, where the cursor is. Screen readers do not say
 * its changes by themselves: for news use a `Toast` or a `Banner`.
 */
export function StatusBar({ label, start, end, ...props }: StatusBarProps): React.ReactElement {
  const { strings } = useDesign();
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
    <div role="group" aria-label={label ?? strings.statusBar} {...props} data-slot="status-bar">
      {hasContent(start) ? (
        <div data-slot="status-bar-start" onBlur={backToFirstLine}>
          {start}
        </div>
      ) : null}
      {hasContent(end) ? (
        <div data-slot="status-bar-end" onBlur={backToFirstLine}>
          {end}
        </div>
      ) : null}
    </div>
  );
}

/** What has no room is on a line below, and the browser shows that line when the keys come to a button on it. */
function backToFirstLine({ currentTarget }: React.FocusEvent<HTMLElement>): void {
  currentTarget.scrollTop = 0;
}

export interface StatusBarItemProps extends Omit<React.ComponentProps<typeof BaseButton>, 'nativeButton' | 'render'> {
  icon?: React.ReactNode;
  /** Say the same in the words: colour alone does not tell everybody. */
  tone?: StatusTone;
}

/** One fact. With `onClick`, or as the `trigger` of a `Menu`, it is a small button. */
export function StatusBarItem({
  icon,
  tone = 'neutral',
  children,
  ref,
  ...props
}: StatusBarItemProps): React.ReactElement {
  const content = (
    <>
      {icon ? (
        <span data-slot="status-bar-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {/* An element, because words directly in the item cannot end with dots. */}
      <span>{children}</span>
    </>
  );
  const isPressable = props.onClick !== undefined || props['aria-haspopup'] !== undefined;
  if (!isPressable) {
    const { disabled: _, type: __, focusableWhenDisabled: ___, ...rest } = props;
    return (
      <span {...(rest as React.ComponentProps<'span'>)} ref={ref} data-slot="status-bar-item" data-tone={tone}>
        {content}
      </span>
    );
  }
  return (
    <BaseButton
      focusableWhenDisabled
      {...props}
      ref={ref}
      data-slot="status-bar-item"
      data-pressable=""
      data-tone={tone}
      data-disabled={props.disabled ? '' : undefined}
    >
      {content}
    </BaseButton>
  );
}
