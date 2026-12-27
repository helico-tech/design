'use client';

import { PreviewCard } from '@base-ui/react/preview-card';
import type * as React from 'react';
import { LayerBoundary } from '../core/boundaries';
import { useDesign } from '../design/provider';
import { LayerArrow, layerProps } from '../layer/layer';

export interface HoverCardProps {
  /** A `Link`, or another component that is a link. */
  trigger: React.ReactElement;
  /** What stands behind the link, shorter. */
  children: React.ReactNode;
  side?: 'bottom' | 'inline-end' | 'inline-start' | 'top';
  align?: 'center' | 'end' | 'start';
  /** Milliseconds under the pointer before it opens. */
  delay?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * A look at what is behind a link, for people with a pointer. It also opens when the link has the focus for a while, but a
 * finger and a screen reader do not get it: they follow the link. So everything in it, also every action, must be on the
 * page behind the link.
 */
export function HoverCard({
  trigger,
  children,
  side = 'bottom',
  align = 'center',
  delay = 600,
  open,
  defaultOpen,
  onOpenChange,
}: HoverCardProps): React.ReactElement {
  const { portal } = useDesign();
  return (
    <PreviewCard.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
    >
      <PreviewCard.Trigger delay={delay} render={trigger} />
      <PreviewCard.Portal container={portal}>
        <PreviewCard.Positioner
          data-slot="hover-card-positioner"
          side={side}
          align={align}
          sideOffset={4}
          collisionPadding={8}
          arrowPadding={12}
        >
          <PreviewCard.Popup {...layerProps('panel')} data-slot="hover-card">
            <LayerBoundary>
              <div data-slot="hover-card-body">{children}</div>
            </LayerBoundary>
            <LayerArrow Arrow={PreviewCard.Arrow} />
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
