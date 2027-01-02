'use client';

import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import type { useRender } from '@base-ui/react/use-render';
import type * as React from 'react';
import { useEarlyKeys } from '../core/early-keys';
import { MenuLayer } from '../menu/menu';

export interface ContextMenuProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The same as in a `Menu`. */
  items: React.ReactNode;
  /** The part of the page that people press with the other button, or hold with a finger. */
  children?: React.ReactNode;
  /** To make an element of the app that part, for example `render={<li />}`. */
  render?: useRender.ComponentProps<'div'>['render'];
  /** Leaves the menu of the browser. */
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Actions about the thing under the pointer. A quick way for who knows it: the same actions must also stand in a `Menu`, a
 * bar or a page, because nothing on the screen says that this one is there.
 */
export function ContextMenu({ items, disabled, onOpenChange, ...props }: ContextMenuProps): React.ReactElement {
  const early = useEarlyKeys<HTMLDivElement>();
  return (
    <BaseContextMenu.Root
      disabled={disabled}
      onOpenChange={(next) => {
        if (next) early.start();
        onOpenChange?.(next);
      }}
    >
      <BaseContextMenu.Trigger {...props} data-slot="context-menu" />
      <MenuLayer Positioner={BaseContextMenu.Positioner} list={early.list}>
        {items}
      </MenuLayer>
    </BaseContextMenu.Root>
  );
}
