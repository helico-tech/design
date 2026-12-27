'use client';

import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { LayerBoundary } from '../core/boundaries';
import { hasContent } from '../core/has-content';
import { ScrollPart } from '../core/scroll-part';
import { useDesign } from '../design/provider';
import type { DialogProps } from '../dialog/dialog';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import type { drawerSpec } from './drawer.spec';

export type DrawerSide = (typeof drawerSpec.axes.side)[number];

export interface DrawerProps extends Omit<DialogProps, 'finalFocus' | 'size'> {
  /** On a phone it is always a sheet at the bottom. */
  side?: DrawerSide;
  size?: (typeof drawerSpec.axes.size)[number];
  /** As in a `Dialog`, or a function for what is only known when it closes. It returns `true` for the default. */
  finalFocus?: DialogProps['finalFocus'] | (() => HTMLElement | true);
}

/** The width of a phone, also on its side in a split window. Of the window, because the drawer lies on the window. */
const phone = '(max-width: 40rem)';

function subscribeToPhone(onChange: () => void): () => void {
  const query = window.matchMedia(phone);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const usePhone = (): boolean =>
  React.useSyncExternalStore(
    subscribeToPhone,
    () => window.matchMedia(phone).matches,
    () => false,
  );

/**
 * A panel from the side, for something that belongs to the page and needs more room than a `Popover`: the details of a row,
 * many filters. A finger pulls it away. For a short task with a clear end use `Dialog`, and for a panel that stays beside
 * the page the inspector of `AppShell`. Keep it mounted and use `open`, as for `Dialog`. With `dismissible={false}` a finger
 * cannot pull it away either.
 */
export function Drawer({
  side = 'end',
  size = 'md',
  title,
  description,
  children,
  footer,
  trigger,
  open,
  defaultOpen,
  onOpenChange,
  dismissible = true,
  initialFocus,
  finalFocus,
}: DrawerProps): React.ReactElement {
  const { direction, portal, strings } = useDesign();
  const popup = React.useRef<HTMLDivElement>(null);
  const isPhone = usePhone();
  const place = isPhone ? 'bottom' : side;
  const isAtRight = (place === 'end') === (direction === 'ltr');
  return (
    <BaseDrawer.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next, details) => {
        // A finger that pulls too far would lose the input as a press beside it does. Then the drawer goes back to its place.
        if (!dismissible && details.reason === 'swipe') details.cancel();
        else onOpenChange?.(next);
      }}
      disablePointerDismissal={!dismissible}
      swipeDirection={place === 'bottom' ? 'down' : isAtRight ? 'right' : 'left'}
    >
      {trigger ? <BaseDrawer.Trigger render={trigger} /> : null}
      {/* A sheet stands where a phone shows its keys: this keeps the field that people type in above them. */}
      <BaseDrawer.VirtualKeyboardProvider>
        <BaseDrawer.Portal container={portal}>
          <BaseDrawer.Backdrop {...layerProps('backdrop')} data-slot="drawer-backdrop" />
          <BaseDrawer.Viewport data-slot="drawer-viewport" data-side={place}>
            <BaseDrawer.Popup
              {...layerProps('drawer')}
              data-slot="drawer"
              data-side={place}
              data-size={size}
              ref={popup}
              // As in a dialog. Under a finger not a field, or the keyboard of the phone comes up at once.
              initialFocus={initialFocus ?? ((type) => (type === 'touch' ? popup.current : true))}
              finalFocus={finalFocus}
            >
              <LayerBoundary>
                {/* Says to the eye that it can be pulled. The cross and Escape do the same. */}
                {place === 'bottom' && dismissible ? <span data-slot="drawer-handle" aria-hidden="true" /> : null}
                <div data-slot="drawer-header">
                  <BaseDrawer.Title data-slot="drawer-title">{title}</BaseDrawer.Title>
                  {hasContent(description) ? (
                    <BaseDrawer.Description data-slot="drawer-description" render={<div />}>
                      {description}
                    </BaseDrawer.Description>
                  ) : null}
                </div>
                {hasContent(children) ? (
                  // People can select text in it with a mouse without pulling the drawer.
                  <BaseDrawer.Content render={<ScrollPart slot="drawer-body">{children}</ScrollPart>} />
                ) : null}
                {hasContent(footer) ? <div data-slot="drawer-footer">{footer}</div> : null}
                {/* Last in the DOM, so that the first field gets the focus and not this button. */}
                <BaseDrawer.Close
                  render={<IconButton label={strings.close} icon={<Icon name="close" />} size="sm" tooltip={false} />}
                />
              </LayerBoundary>
            </BaseDrawer.Popup>
          </BaseDrawer.Viewport>
        </BaseDrawer.Portal>
      </BaseDrawer.VirtualKeyboardProvider>
    </BaseDrawer.Root>
  );
}

/** A button that closes the drawer around it. */
export function DrawerClose(props: ButtonProps): React.ReactElement {
  return <BaseDrawer.Close render={<Button {...props} />} />;
}
