'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import * as React from 'react';
import { LayerBoundary } from '../core/boundaries';
import { isPageStop, moveBetweenFocusAreas, pageStop } from '../core/focus-areas';
import { ScrollPart } from '../core/scroll-part';
import { useControlled } from '../core/use-controlled';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import type { floatingPanelSpec } from './floating-panel.spec';

export interface FloatingPanelPosition {
  /** Pixel offsets from the top left of the window, element or selection. */
  x: number;
  y: number;
  /** Pixel dimensions after manual resizing. Leave out for the preset size. */
  width?: number;
  height?: number;
}

export interface FloatingPanelProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  title: React.ReactNode;
  position?: FloatingPanelPosition;
  defaultPosition?: FloatingPanelPosition;
  onPositionChange?: (position: FloatingPanelPosition) => void;
  resizable?: boolean;
  minimizable?: boolean;
  anchor?: (typeof floatingPanelSpec.attributes.anchor)[number];
  /** An element to follow, or the selected object with `anchor="selection"`. Without it, selection follows selected text. */
  anchorRef?: React.RefObject<HTMLElement | null>;
  size?: (typeof floatingPanelSpec.axes.size)[number];
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

type Point = Pick<FloatingPanelPosition, 'x' | 'y'>;
type PanelBox = Point & { width: number; height: number };
type Mode = 'move' | 'resize';

const keepBetween = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(Number.isFinite(value) ? value : min, max));

const windowOrigin = { x: 0, y: 0 };

function selectionOrigin(panel: HTMLElement): Point | undefined {
  const selection = panel.ownerDocument.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  if (range.intersectsNode(panel)) return;
  const rect = range.getBoundingClientRect();
  if (rect.width && rect.height) return { x: rect.left, y: rect.bottom };
}

const arrows: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const defaultPlace: FloatingPanelPosition = { x: 16, y: 16 };

/** A non-modal utility panel. Arrow keys move or resize it, and F6 switches its focus with the page. */
export function FloatingPanel({
  title,
  position,
  defaultPosition = defaultPlace,
  onPositionChange,
  resizable,
  minimizable,
  anchor = 'window',
  anchorRef,
  size = 'md',
  trigger,
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  children,
  ref,
  ...props
}: FloatingPanelProps): React.ReactElement {
  const { strings, portal } = useDesign();
  const name = typeof title === 'string' ? title : strings.floatingPanelName;
  const [open, setOpen] = useControlled(controlled, defaultOpen, onOpenChange);
  const [place, setPlace] = useControlled(position, defaultPosition);
  const [minimized, setMinimized] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [box, bind] = useOwnElement<HTMLDivElement>(undefined);
  React.useImperativeHandle(ref, () => box!, [box]);
  const dock = React.useRef({ x: place.x, y: place.y });
  const lastSelection = React.useRef(windowOrigin);
  const opener = React.useRef<HTMLButtonElement>(null);
  const previous = React.useRef<HTMLElement | null>(null);
  const grab = React.useRef<{ id: number; x: number; y: number; rect: PanelBox } | null>(null);
  // The dialog portal is only rendered in the browser, so these styles are not in the server HTML.
  const geometry = {
    '--ui-floating-width': place.width,
    '--ui-floating-height': minimized ? undefined : place.height,
  } as React.CSSProperties;
  const origin = (): Point => {
    if (anchor === 'window') return windowOrigin;
    const rect = anchorRef?.current?.getBoundingClientRect();
    if (rect) return { x: rect.left, y: rect.bottom };
    if (anchor !== 'selection' || !box) return windowOrigin;
    const point = selectionOrigin(box);
    if (point) lastSelection.current = point;
    return lastSelection.current;
  };
  const locate = React.useEffectEvent(() => {
    if (!box || !open) return;
    const point = origin();
    const x = keepBetween(point.x + place.x, 0, document.documentElement.clientWidth - box.offsetWidth);
    const y = keepBetween(point.y + place.y, 0, document.documentElement.clientHeight - box.offsetHeight);
    dock.current = { x, y };
    box.style.setProperty('--ui-floating-x', String(x));
    box.style.setProperty('--ui-floating-y', String(y));
  });
  React.useLayoutEffect(() => locate());
  React.useEffect(() => {
    if (!box || !open) return;
    const measure = (): void => locate();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (anchorRef?.current) observer.observe(anchorRef.current);
    window.addEventListener('resize', measure);
    if (anchor !== 'window') {
      document.addEventListener('selectionchange', measure);
      document.addEventListener('scroll', measure, true);
    }
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      document.removeEventListener('selectionchange', measure);
      document.removeEventListener('scroll', measure, true);
    };
  }, [box, open, anchor, anchorRef]);

  const restorePage = (): HTMLElement | false => {
    const doc = box?.ownerDocument ?? document;
    if (!box?.contains(doc.activeElement) && doc.activeElement !== doc.body) return false;
    return (
      [previous.current, opener.current].find((item) => item?.isConnected && isPageStop(item)) ?? pageStop(doc) ?? false
    );
  };
  React.useEffect(() => {
    if (!box || !open) return;
    const doc = box.ownerDocument;
    const listen = (event: KeyboardEvent): void => moveBetweenFocusAreas(event, doc);
    // Take the turn before Base UI's toast-only F6 listener. Other listeners see defaultPrevented.
    doc.defaultView?.addEventListener('keydown', listen, true);
    return () => doc.defaultView?.removeEventListener('keydown', listen, true);
  }, [box, open]);

  // Use layout coordinates even while a design changes the visual transform during opening.
  const layoutBox = (element: HTMLElement): PanelBox => ({
    ...dock.current,
    width: element.offsetWidth,
    height: element.offsetHeight,
  });

  const changed = (mode: Mode, rect: PanelBox, dx: number, dy: number): void => {
    const fromLeft = mode === 'resize' && box && getComputedStyle(box).direction === 'rtl';
    const point = origin();
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    const room = fromLeft ? rect.x + rect.width : width - rect.x;
    const nextWidth = keepBetween(rect.width + (fromLeft ? -dx : dx), Math.min(128, room), room);
    const next =
      mode === 'move'
        ? {
            ...place,
            x: keepBetween(rect.x + dx, 0, width - rect.width) - point.x,
            y: keepBetween(rect.y + dy, 0, height - rect.height) - point.y,
          }
        : {
            x: rect.x + (fromLeft ? rect.width - nextWidth : 0) - point.x,
            y: rect.y - point.y,
            width: nextWidth,
            height: keepBetween(rect.height + dy, Math.min(80, height - rect.y), height - rect.y),
          };
    setPlace(next);
    onPositionChange?.(next);
  };

  const handle = (mode: Mode): React.ComponentProps<'button'> => ({
    type: 'button',
    onKeyDown: (event) => {
      const delta = arrows[event.key];
      if (!delta || !box || event.defaultPrevented) return;
      event.preventDefault();
      const pace = event.shiftKey ? 32 : 8;
      const direction = mode === 'resize' && getComputedStyle(box).direction === 'rtl' ? -1 : 1;
      changed(mode, layoutBox(box), delta[0] * pace * direction, delta[1] * pace);
    },
    onPointerDown: (event) => {
      if (!box || !event.isPrimary || event.button !== 0) return;
      grab.current = { id: event.pointerId, x: event.clientX, y: event.clientY, rect: layoutBox(box) };
      event.currentTarget.focus({ preventScroll: true });
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event) => {
      const current = grab.current;
      if (!current || current.id !== event.pointerId) return;
      if (!dragging) setDragging(true);
      changed(mode, current.rect, event.clientX - current.x, event.clientY - current.y);
    },
    onLostPointerCapture: () => {
      grab.current = null;
      setDragging(false);
    },
  });

  return (
    <BaseDialog.Root
      modal={false}
      disablePointerDismissal
      open={open}
      onOpenChange={(next, details) => {
        if (details.reason === 'escape-key' && !box?.contains(document.activeElement)) {
          details.cancel();
          details.allowPropagation();
          return;
        }
        if (next) previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setOpen(next);
      }}
    >
      {trigger ? <BaseDialog.Trigger ref={opener} render={trigger} /> : null}
      <BaseDialog.Portal container={portal}>
        <BaseDialog.Popup
          {...props}
          {...layerProps('panel')}
          ref={bind}
          style={{ ...props.style, ...geometry }}
          initialFocus={false}
          finalFocus={restorePage}
          data-slot="floating-panel"
          data-size={size}
          data-anchor={anchor}
          data-minimized={minimized ? '' : undefined}
          data-sized={place.height === undefined ? undefined : ''}
          data-dragging={dragging ? '' : undefined}
        >
          <LayerBoundary>
            <div data-slot="floating-panel-header">
              <BaseDialog.Title data-slot="floating-panel-title">{title}</BaseDialog.Title>
              <button
                {...handle('move')}
                data-slot="floating-panel-move"
                aria-label={strings.panelMove.replace('{name}', () => name)}
              >
                <Icon name="drag" />
              </button>
              {minimizable ? (
                <span data-slot="floating-panel-minimize">
                  <IconButton
                    icon={<Icon name={minimized ? 'disclosure' : 'decrease'} />}
                    label={minimized ? strings.panelRestore : strings.panelMinimize}
                    aria-expanded={!minimized}
                    onClick={() => setMinimized(!minimized)}
                  />
                </span>
              ) : null}
              <span data-slot="floating-panel-close">
                <BaseDialog.Close render={<IconButton label={strings.close} icon={<Icon name="close" />} />} />
              </span>
            </div>
            <ScrollPart slot="floating-panel-body" hidden={minimized}>
              {children}
            </ScrollPart>
            {resizable && !minimized ? (
              <button
                {...handle('resize')}
                data-slot="floating-panel-resize"
                aria-label={strings.panelResize.replace('{name}', () => name)}
              >
                <Icon name="drag" />
              </button>
            ) : null}
          </LayerBoundary>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
