'use client';

/* oxlint-disable jsx-a11y/prefer-tag-over-role, jsx-a11y/no-noninteractive-element-interactions -- Move and resize are two-dimensional keyboard controls without a native equivalent. */

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { Button } from '../button/button';
import { useCssVariables } from '../core/use-css-variables';
import { useDisabled } from '../core/disabled-context';
import { useDesign } from '../design/provider';
import { Field } from '../field/field';
import { FieldContext, useFieldControl } from '../field/field-context';
import { NumberField } from '../number-field/number-field';
import { Slider } from '../slider/slider';
import type { CropRect, CropShape } from './crop-image';

export { type CropImageOptions, type CropRect, type CropShape, cropImage } from './crop-image';

export interface ImageCropperProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onLoad'> {
  src: string;
  alt?: string;
  ratio?: number;
  shape?: CropShape;
  /** Initial magnification, from 1 to 8. The zoom slider changes it after the image is loaded. */
  zoom?: number;
  disabled?: boolean;
  onCrop: (rect: CropRect) => void;
  onLoadError?: () => void;
}

type Pixels = Pick<CropRect, 'width' | 'height'>;
type Point = Pick<CropRect, 'x' | 'y'>;
type Gesture = { rect: CropRect; points: Point[]; mode: 'move' | 'resize' };

const limited = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const between = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

function fit(
  next: CropRect,
  image: Pixels,
  ratio?: number,
  axis: 'width' | 'height' = 'width',
  anchor = false,
): CropRect {
  let width = next.width;
  let height = next.height;
  const roomWidth = image.width - (anchor ? next.x : 0);
  const roomHeight = image.height - (anchor ? next.y : 0);
  if (ratio !== undefined) {
    if (axis === 'height') {
      height = limited(height, 1, Math.min(roomHeight, Math.floor(roomWidth / ratio)));
      width = height * ratio;
    } else {
      width = limited(width, 1, Math.min(roomWidth, Math.floor(roomHeight * ratio)));
      height = width / ratio;
    }
  }
  width = limited(Math.round(width), 1, roomWidth);
  height = limited(Math.round(height), 1, roomHeight);
  return {
    x: limited(Math.round(next.x), 0, image.width - width),
    y: limited(Math.round(next.y), 0, image.height - height),
    width,
    height,
  };
}

/** Sets a frame in decoded image pixels with pointer, pinch, arrow keys or number fields. */
export function ImageCropper(props: ImageCropperProps): React.ReactElement {
  return <Cropper key={JSON.stringify([props.src, props.shape, props.ratio, props.zoom])} {...props} />;
}

function Cropper({
  src,
  alt,
  ratio: ownRatio,
  shape = 'free',
  zoom = 1,
  disabled,
  onCrop,
  onLoadError,
  ...props
}: ImageCropperProps): React.ReactElement {
  const { strings } = useDesign();
  const field = useFieldControl('group', undefined, false);
  const blocked = useDisabled(disabled || field?.disabled);
  const ratio = shape !== 'free' ? 1 : ownRatio && Number.isFinite(ownRatio) && ownRatio > 0 ? ownRatio : undefined;
  const initialZoom = Number.isFinite(zoom) ? limited(zoom, 1, 8) : 1;
  const [dimensions, setDimensions] = React.useState<Pixels>();
  const [selection, setSelection] = React.useState<CropRect>();
  const [failed, setFailed] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const points = React.useRef(new Map<number, Point>());
  const gesture = React.useRef<Gesture | null>(null);
  const full = dimensions ? fit({ x: 0, y: 0, ...dimensions }, dimensions, ratio) : undefined;
  const frame =
    dimensions && full
      ? (selection ??
        fit(
          {
            x: (dimensions.width - full.width / initialZoom) / 2,
            y: (dimensions.height - full.height / initialZoom) / 2,
            width: full.width / initialZoom,
            height: full.height / initialZoom,
          },
          dimensions,
          ratio,
        ))
      : undefined;
  const css = useCssVariables<HTMLDivElement>({
    '--ui-crop-x': frame && dimensions ? frame.x / dimensions.width : 0,
    '--ui-crop-y': frame && dimensions ? frame.y / dimensions.height : 0,
    '--ui-crop-width': frame && dimensions ? frame.width / dimensions.width : 0,
    '--ui-crop-height': frame && dimensions ? frame.height / dimensions.height : 0,
  });

  const load = (image: HTMLImageElement): void => {
    const { naturalWidth: width, naturalHeight: height } = image;
    if (width && height)
      setDimensions((prior) => (prior?.width === width && prior.height === height ? prior : { width, height }));
  };
  const failedOnce = React.useRef(false);
  const fail = (): void => {
    if (failedOnce.current) return;
    failedOnce.current = true;
    setFailed(true);
    onLoadError?.();
  };
  const existingImage = React.useEffectEvent((image: HTMLImageElement): void => {
    if (image.complete) {
      if (image.naturalWidth) load(image);
      else fail();
    }
  });
  const imageRef = React.useRef<HTMLImageElement>(null);
  React.useLayoutEffect(() => {
    if (imageRef.current) existingImage(imageRef.current);
  }, []);

  const setFrame = (next: CropRect, axis?: 'width' | 'height', anchor = false): void => {
    if (!blocked && dimensions) setSelection(fit(next, dimensions, anchor ? ratio : undefined, axis, anchor));
  };
  const coords = (event: React.PointerEvent<HTMLDivElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) * dimensions!.width) / box.width,
      y: ((event.clientY - box.top) * dimensions!.height) / box.height,
    };
  };
  const end = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (!points.current.delete(event.pointerId)) return;
    if (points.current.size && frame)
      gesture.current = { rect: frame, points: [...points.current.values()], mode: 'move' };
    else {
      gesture.current = null;
      setDragging(false);
    }
  };
  const key = (event: React.KeyboardEvent, resize: boolean): void => {
    if (!frame || blocked || event.defaultPrevented) return;
    const step = event.shiftKey ? 10 : 1;
    const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
    const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    setFrame(
      resize
        ? { ...frame, width: frame.width + dx, height: frame.height + dy }
        : { ...frame, x: frame.x + dx, y: frame.y + dy },
      dx ? 'width' : 'height',
      resize,
    );
  };
  const zoomValue = frame && full ? limited(Math.min(full.width / frame.width, full.height / frame.height), 1, 8) : 1;
  const names = { x: strings.cropX, y: strings.cropY, width: strings.cropWidth, height: strings.cropHeight };

  return (
    <div
      {...props}
      role={field ? 'group' : props.role}
      aria-labelledby={props['aria-labelledby'] ?? field?.labelId}
      aria-describedby={props['aria-describedby'] ?? field?.describedBy}
      data-slot="image-cropper"
      data-shape={shape}
      data-dragging={dragging ? '' : undefined}
      data-loading={!failed && !frame ? '' : undefined}
      data-invalid={failed ? '' : undefined}
    >
      <div
        {...css}
        dir="ltr"
        data-slot="crop-stage"
        role="presentation"
        onPointerDown={(event) => {
          if (
            !frame ||
            blocked ||
            event.button !== 0 ||
            points.current.size >= 2 ||
            !(event.target instanceof Element) ||
            !event.currentTarget.contains(event.target)
          )
            return;
          const sizeHandle = event.target.closest('[data-slot="crop-resize"]');
          if (!points.current.size && !event.target.closest('[data-slot="crop-frame"]')) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          points.current.set(event.pointerId, coords(event));
          gesture.current = { rect: frame, points: [...points.current.values()], mode: sizeHandle ? 'resize' : 'move' };
          setDragging(true);
        }}
        onPointerMove={(event) => {
          const start = gesture.current;
          if (!start || !points.current.has(event.pointerId) || !dimensions) return;
          const point = coords(event);
          points.current.set(event.pointerId, point);
          const [first, second] = [...points.current.values()];
          const [a, b] = start.points;
          if (!first || !a) return;
          const { rect } = start;
          if (second && b) {
            const scale = Math.min(
              distance(first, second) / Math.max(distance(a, b), 1),
              dimensions.width / rect.width,
              dimensions.height / rect.height,
            );
            const before = between(a, b);
            const after = between(first, second);
            const width = rect.width * scale;
            const height = rect.height * scale;
            setFrame({
              x: rect.x + after.x - before.x + (rect.width - width) / 2,
              y: rect.y + after.y - before.y + (rect.height - height) / 2,
              width,
              height,
            });
          } else {
            const dx = point.x - a.x;
            const dy = point.y - a.y;
            setFrame(
              start.mode === 'move'
                ? { ...rect, x: rect.x + dx, y: rect.y + dy }
                : {
                    ...rect,
                    width: rect.width + dx,
                    height: rect.height + dy,
                  },
              ratio && Math.abs(dy * ratio) > Math.abs(dx) ? 'height' : 'width',
              start.mode === 'resize',
            );
          }
        }}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        {!failed && (
          <img
            ref={imageRef}
            src={src}
            alt={alt ?? strings.cropPreview}
            draggable={false}
            data-slot="crop-image"
            onLoad={(event) => load(event.currentTarget)}
            onError={fail}
          />
        )}
        {frame && (
          <>
            <div
              data-slot="crop-frame"
              role="group"
              aria-label={strings.cropMove}
              tabIndex={blocked ? -1 : 0}
              onKeyDown={(event) => {
                if (event.target === event.currentTarget) key(event, false);
              }}
            >
              <div
                data-slot="crop-resize"
                role="group"
                aria-label={strings.cropResize}
                tabIndex={blocked ? -1 : 0}
                onKeyDown={(event) => key(event, true)}
              />
            </div>
          </>
        )}
      </div>
      {(!frame || failed) && (
        <output data-slot="crop-message">{failed ? strings.imageLoadFailed : strings.loading}</output>
      )}
      {frame && full && dimensions && (
        <BaseField.Root
          render={() => (
            <FieldContext value={null}>
              <div data-slot="crop-controls">
                <Slider
                  aria-label={strings.cropZoom}
                  min={1}
                  max={8}
                  step={0.1}
                  format={{ style: 'percent', maximumFractionDigits: 0 }}
                  disabled={blocked}
                  value={zoomValue}
                  showValue
                  onValueChange={(next) => {
                    const factor = zoomValue / next;
                    const width = frame.width * factor;
                    const height = frame.height * factor;
                    setFrame({
                      x: frame.x + (frame.width - width) / 2,
                      y: frame.y + (frame.height - height) / 2,
                      width,
                      height,
                    });
                  }}
                />
                <div data-slot="crop-numbers">
                  {(Object.keys(names) as (keyof CropRect)[]).map((part) => (
                    <Field key={part} label={names[part]}>
                      <NumberField
                        disabled={blocked}
                        min={part === 'x' || part === 'y' ? 0 : 1}
                        value={frame[part]}
                        size="sm"
                        onValueChange={(next) => {
                          if (next === null) return;
                          const sizing = part === 'width' || part === 'height';
                          setFrame({ ...frame, [part]: next }, sizing ? part : undefined, sizing);
                        }}
                      />
                    </Field>
                  ))}
                </div>
                <Button variant="primary" disabled={blocked} onClick={() => onCrop(frame)}>
                  {strings.cropApply}
                </Button>
              </div>
            </FieldContext>
          )}
        />
      )}
    </div>
  );
}
