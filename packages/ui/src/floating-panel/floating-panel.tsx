'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import * as React from 'react';
import { LayerBoundary } from '../core/boundaries';
import { tabStops } from '../core/focus';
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
  anchor?: (typeof floatingPanelSpec.axes.anchor)[number];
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

function origin(anchor: FloatingPanelProps['anchor'], element: HTMLElement | null | undefined): Point {
  const selection = anchor === 'selection' ? window.getSelection() : null;
  const rect =
    (anchor === 'element' || anchor === 'selection') && element
      ? element.getBoundingClientRect()
      : selection?.rangeCount
        ? selection.getRangeAt(0).getBoundingClientRect()
        : undefined;
  return { x: rect?.left ?? 0, y: rect?.bottom ?? 0 };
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
  const [dock, setDock] = React.useState({ x: place.x, y: place.y });
  const moveButton = React.useRef<HTMLButtonElement>(null);
  const opener = React.useRef<HTMLButtonElement>(null);
  const previous = React.useRef<HTMLElement | null>(null);
  const grab = React.useRef<{ id: number; x: number; y: number; rect: PanelBox } | null>(null);
  // The dialog portal is only rendered in the browser, so these styles are not in the server HTML.
  const geometry = {
    '--ui-floating-x': dock.x,
    '--ui-floating-y': dock.y,
    '--ui-floating-width': place.width,
    '--ui-floating-height': minimized ? undefined : place.height,
  } as React.CSSProperties;
  const locate = React.useEffectEvent(() => {
    if (!box || !open) return;
    const point = origin(anchor, anchorRef?.current);
    const x = keepBetween(point.x + place.x, 0, document.documentElement.clientWidth - box.offsetWidth);
    const y = keepBetween(point.y + place.y, 0, document.documentElement.clientHeight - box.offsetHeight);
    setDock((current) => (current.x === x && current.y === y ? current : { x, y }));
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

  const restorePage = (): void => {
    const fallback = [...document.querySelectorAll<HTMLElement>(tabStops)].find(
      (part) => !part.closest('[data-slot="floating-panel"]') && part.getClientRects().length > 0,
    );
    const focus = previous.current?.isConnected
      ? previous.current
      : opener.current?.isConnected
        ? opener.current
        : fallback;
    focus?.focus({ preventScroll: true });
  };
  const pageKey = React.useEffectEvent((event: KeyboardEvent) => {
    const focus = document.activeElement;
    if (!box || !open || event.defaultPrevented || event.key !== 'F6' || event.altKey || event.ctrlKey || event.metaKey)
      return;
    if (box.contains(focus)) restorePage();
    else {
      if (focus?.closest('[data-slot="floating-panel"]')) return;
      previous.current = focus instanceof HTMLElement && focus !== document.body ? focus : null;
      moveButton.current?.focus({ preventScroll: true });
    }
    event.preventDefault();
  });
  React.useEffect(() => {
    const listen = (event: KeyboardEvent): void => pageKey(event);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  // Use layout coordinates even while a design changes the visual transform during opening.
  const layoutBox = (element: HTMLElement): PanelBox => ({
    ...dock,
    width: element.offsetWidth,
    height: element.offsetHeight,
  });

  const changed = (mode: Mode, rect: PanelBox, dx: number, dy: number): void => {
    const point = origin(anchor, anchorRef?.current);
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    const next =
      mode === 'move'
        ? {
            ...place,
            x: keepBetween(rect.x + dx, 0, width - rect.width) - point.x,
            y: keepBetween(rect.y + dy, 0, height - rect.height) - point.y,
          }
        : {
            x: rect.x - point.x,
            y: rect.y - point.y,
            width: keepBetween(rect.width + dx, Math.min(128, width - rect.x), width - rect.x),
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
      changed(mode, layoutBox(box), delta[0] * pace, delta[1] * pace);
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
      onOpenChange={(next) => {
        if (next) previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        else if (box?.contains(document.activeElement)) restorePage();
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
          finalFocus={false}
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
                ref={moveButton}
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
