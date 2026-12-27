'use client';

import { ScrollArea as BaseScrollArea } from '@base-ui/react/scroll-area';
import type * as React from 'react';
import { useOwnElement } from '../core/use-own-element';
import { useScrollTabStop } from '../core/use-scroll-tab-stop';
import type { scrollAreaSpec } from './scroll-area.spec';

export interface ScrollAreaProps extends Omit<
  React.ComponentProps<typeof BaseScrollArea.Root>,
  'aria-label' | 'onScroll' | 'render'
> {
  /** Which way it goes. It never gets a bar for the other way. */
  scrolls?: (typeof scrollAreaSpec.attributes.scrolls)[number];
  /** What is in it. Give one when it holds only text: the keyboard then stops here, and people hear where they are. */
  label?: string;
  /** What moves, and has `scrollTop` and `scrollTo()`. `ref` is the box around it. */
  viewportRef?: React.Ref<HTMLDivElement>;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  children: React.ReactNode;
}

/**
 * A box of a fixed height with the scroll bars of the design. It takes the height of its parent, or no more than what is
 * in it. A page, a pane of the app and a `Table` scroll by themselves and need none.
 */
export function ScrollArea({
  scrolls = 'vertical',
  label,
  viewportRef,
  onScroll,
  children,
  ...props
}: ScrollAreaProps): React.ReactElement {
  const [viewport, setViewport] = useOwnElement(viewportRef);
  const isStop = useScrollTabStop(viewport);
  return (
    <BaseScrollArea.Root {...props} data-slot="scroll-area" data-scrolls={scrolls}>
      <BaseScrollArea.Viewport
        ref={setViewport}
        // Base UI makes it a stop also when a link in it is one already.
        tabIndex={isStop ? 0 : -1}
        role={label ? 'region' : undefined}
        aria-label={label}
        onScroll={onScroll}
        data-slot="scroll-area-viewport"
      >
        <BaseScrollArea.Content
          // Base UI makes room for the longest word. Without a bar for it nobody would find its end, so it breaks.
          style={scrolls === 'vertical' ? { minWidth: 0 } : undefined}
          data-slot="scroll-area-content"
        >
          {children}
        </BaseScrollArea.Content>
      </BaseScrollArea.Viewport>
      {scrolls === 'horizontal' ? null : (
        <BaseScrollArea.Scrollbar orientation="vertical" data-slot="scroll-area-bar">
          <BaseScrollArea.Thumb data-slot="scroll-area-thumb" />
        </BaseScrollArea.Scrollbar>
      )}
      {scrolls === 'vertical' ? null : (
        <BaseScrollArea.Scrollbar orientation="horizontal" data-slot="scroll-area-bar">
          <BaseScrollArea.Thumb data-slot="scroll-area-thumb" />
        </BaseScrollArea.Scrollbar>
      )}
    </BaseScrollArea.Root>
  );
}
