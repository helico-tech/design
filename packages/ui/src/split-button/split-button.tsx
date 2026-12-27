'use client';

import type * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { ControlSizeProvider, useControlSize } from '../core/control-size';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Menu } from '../menu/menu';
import type { splitButtonSpec } from './split-button.spec';

export interface SplitButtonProps extends Omit<ButtonProps, 'variant'> {
  variant?: (typeof splitButtonSpec.axes.variant)[number];
  /** The other ways to do it, as in a `Menu`. The action of the button itself is not one of them. */
  items: React.ReactNode;
  /** The name of the half with the menu. Say more than "More options" when there are two of these on a page. */
  menuLabel?: string;
}

/**
 * The action that people nearly always want, with the other ways behind it: "Save", and in the menu "Save as a copy". When
 * no way is the usual one, use a `Menu` with one button. All props but these are for the button with the words.
 */
export function SplitButton({
  variant = 'secondary',
  tone = 'neutral',
  size,
  items,
  menuLabel,
  loading,
  disabled,
  ...props
}: SplitButtonProps): React.ReactElement {
  const { strings } = useDesign();
  const controlSize = useControlSize(size);
  return (
    <div data-slot="split-button" data-variant={variant} data-tone={tone}>
      <ControlSizeProvider size={controlSize}>
        <Button {...props} variant={variant} tone={tone} loading={loading} disabled={disabled} />
        <Menu
          align="end"
          trigger={
            <IconButton
              label={menuLabel ?? strings.moreOptions}
              icon={<Icon name="selectArrow" />}
              variant={variant}
              tone={tone}
              // The action can take long, and then the other ways must wait too.
              disabled={disabled || loading}
              tooltip={false}
            />
          }
        >
          {items}
        </Menu>
      </ControlSizeProvider>
    </div>
  );
}
