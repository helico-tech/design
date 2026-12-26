'use client';

import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar';
import * as React from 'react';
import { Button, type ButtonTone } from '../button/button';
import { type ControlSize, ControlSizeProvider, useControlSize } from '../core/control-size';
import { IconButton } from '../icon-button/icon-button';

export type ToolbarDisplay = 'icon' | 'label';

/** Set by `AppShell` for each region, because the same actions are icons in a Mac toolbar and words in a page header. */
export const ToolbarDisplayContext: React.Context<ToolbarDisplay> = React.createContext<ToolbarDisplay>('icon');

export interface ToolbarProps extends Omit<React.ComponentProps<typeof BaseToolbar.Root>, 'render'> {
  /** What the group of controls is about, for screen readers. */
  label: string;
  /** Leave it out to follow the container. */
  display?: ToolbarDisplay;
  /** Leave it out to follow the container. */
  size?: ControlSize;
}

/** A row of related actions with one tab stop. Arrow keys move inside it. */
export function Toolbar({ label, display, size, children, ...props }: ToolbarProps): React.ReactElement {
  const containerDisplay = React.useContext(ToolbarDisplayContext);
  const controlSize = useControlSize(size);
  const activeDisplay = display ?? containerDisplay;
  return (
    <ToolbarDisplayContext value={activeDisplay}>
      <ControlSizeProvider size={controlSize}>
        <BaseToolbar.Root {...props} aria-label={label} data-slot="toolbar" data-display={activeDisplay}>
          {children}
        </BaseToolbar.Root>
      </ControlSizeProvider>
    </ToolbarDisplayContext>
  );
}

export interface ToolbarButtonProps {
  /** The name of the action. It is the text, or the tooltip when the toolbar shows icons. */
  children: string;
  icon?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  /** For the one main action. Shown as filled where the design uses text buttons. */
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
  primary = false,
  tone,
  pressed,
  shortcut,
  loading,
  disabled,
  ...props
}: ToolbarButtonProps): React.ReactElement {
  const display = React.useContext(ToolbarDisplayContext);
  const blocked = disabled || loading;
  if (display === 'icon' && icon) {
    return (
      <BaseToolbar.Button
        {...props}
        disabled={blocked}
        render={
          <IconButton
            label={children}
            icon={icon}
            tone={tone}
            pressed={pressed}
            shortcut={shortcut}
            loading={loading}
            disabled={disabled}
          />
        }
      />
    );
  }
  let variant: 'ghost' | 'primary' | 'secondary' = 'ghost';
  if (display === 'label') variant = primary ? 'primary' : 'secondary';
  return (
    <BaseToolbar.Button
      {...props}
      disabled={blocked}
      aria-pressed={pressed}
      data-pressed={pressed ? '' : undefined}
      render={
        <Button variant={variant} tone={tone} icon={icon} loading={loading} disabled={disabled}>
          {children}
        </Button>
      }
    />
  );
}

export interface ToolbarGroupProps extends Omit<React.ComponentProps<typeof BaseToolbar.Group>, 'render'> {
  label: string;
}

/** Actions that belong together, such as alignment. */
export function ToolbarGroup({ label, ...props }: ToolbarGroupProps): React.ReactElement {
  return <BaseToolbar.Group {...props} aria-label={label} data-slot="toolbar-group" />;
}

export function ToolbarSeparator(): React.ReactElement {
  return <BaseToolbar.Separator data-slot="toolbar-separator" />;
}
