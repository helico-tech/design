'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { useDisabled } from '../core/disabled-context';
import { useFocusAfterRemoval } from '../core/focus';
import { fill } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { Dialog, DialogClose } from '../dialog/dialog';
import { Dropzone, type FileRejection } from '../dropzone/dropzone';
import { cropImage, type CropRect, type CropShape, ImageCropper } from '../image-cropper/image-cropper';

export type ImageValue = File | string | null;

export interface ImageFieldProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue'> {
  value?: ImageValue;
  defaultValue?: ImageValue;
  onValueChange?: (value: ImageValue) => void;
  onReject?: (rejected: FileRejection[]) => void;
  name?: string;
  alt?: string;
  shape?: 'square' | 'circle' | 'wide';
  /** Crop a chosen picture before committing it. A cropped picture is returned as a PNG File. */
  crop?: boolean | { shape?: CropShape; ratio?: number };
  maxSize?: number;
  disabled?: boolean;
  invalid?: boolean;
  loading?: boolean;
}

function useObjectUrl(value: ImageValue): string | undefined {
  const file = value && typeof value !== 'string' ? value : null;
  const [preview, setPreview] = React.useState<{ file: File; url: string }>();
  React.useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    // oxlint-disable-next-line react/set-state-in-effect -- The browser resource must be created outside rendering.
    setPreview({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return typeof value === 'string' ? value : preview?.file === file ? preview.url : undefined;
}

function RemovePicture({
  label,
  onRemove,
  instead,
  disabled,
}: {
  label: string;
  onRemove: () => void;
  instead: () => HTMLElement | null;
  disabled: boolean;
}): React.ReactElement {
  const part = useFocusAfterRemoval<HTMLSpanElement>(undefined, instead);
  return (
    <span data-slot="image-field-remove" ref={part}>
      <Button size="sm" disabled={disabled} onClick={onRemove}>
        {label}
      </Button>
    </span>
  );
}

/** Choose or replace one picture. Uploading, storage and server-side validation are the app's job. */
export function ImageField({
  value,
  defaultValue,
  onValueChange,
  onReject,
  name,
  alt,
  shape = 'square',
  crop,
  maxSize,
  disabled,
  invalid,
  loading,
  ref,
  ...props
}: ImageFieldProps): React.ReactElement {
  const { strings } = useDesign();
  const blocked = useDisabled(disabled);
  const [current, setCurrent, reset] = useFormValue<ImageValue>(value, defaultValue, null, onValueChange);
  const [element, attach] = useOwnElement(ref);
  const [pending, setPending] = React.useState<{ base: ImageValue; source: NonNullable<ImageValue> }>();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [brokenPreview, setBrokenPreview] = React.useState<string>();
  const request = React.useRef<object | null>(null);
  const submitted = React.useRef<HTMLInputElement>(null);
  const focusBack = React.useRef<HTMLElement | null>(null);
  const opening = pending?.base === current && !blocked && !loading && crop ? pending : undefined;
  const image = useObjectUrl(current);
  const cropSource = useObjectUrl(opening?.source ?? null);
  const file = current && typeof current !== 'string' ? current : null;
  const chooseButton = (): HTMLElement | null => element?.querySelector('[data-slot="file-button"] button') ?? null;

  if (pending && pending !== opening) {
    setPending(undefined);
    setBusy(false);
    setError('');
  }
  React.useLayoutEffect(
    () => () => {
      request.current = null;
    },
    [opening],
  );

  const syncFile = (): void => {
    if (!submitted.current || !file) return;
    const files = new DataTransfer();
    files.items.add(file);
    submitted.current.files = files.files;
  };
  React.useLayoutEffect(syncFile, [file, name]);
  const close = (): void => {
    request.current = null;
    setPending(undefined);
    setBusy(false);
    setError('');
  };
  useFormReset(element, () => {
    close();
    reset();
    syncFile();
  });
  const start = (source: NonNullable<ImageValue>): void => {
    if (blocked || loading) return;
    close();
    focusBack.current = chooseButton();
    setPending({ base: current, source });
  };
  const apply = async (rect: CropRect): Promise<void> => {
    if (!opening || !cropSource || request.current) return;
    const running = {};
    request.current = running;
    setBusy(true);
    setError('');
    try {
      const result = await cropImage(opening.source, rect, {
        shape: typeof crop === 'object' ? crop.shape : undefined,
      });
      if (request.current !== running) return;
      const base = (typeof opening.source === 'string' ? 'picture' : opening.source.name).replace(/\.[^.]*$/, '');
      close();
      setCurrent(new File([result], base + '.png', { type: result.type }));
    } catch {
      if (request.current !== running) return;
      request.current = null;
      setBusy(false);
      setError(strings.imageCropFailed);
    }
  };

  const previewAlt = alt ?? (file ? file.name : strings.imagePreview);
  return (
    <div
      {...props}
      ref={attach}
      data-slot="image-field"
      data-shape={shape}
      data-filled={current ? '' : undefined}
      aria-busy={loading || busy || undefined}
      data-loading={loading || busy ? '' : undefined}
      data-invalid={invalid || Boolean(image && brokenPreview === image) ? '' : undefined}
    >
      <Dropzone
        aria-label={props['aria-label'] ?? strings.imageChoose}
        accept="image/*,.jpg,.jpeg,.png,.gif,.webp,.heic,.avif,.svg"
        buttonLabel={current ? strings.imageReplace : strings.imageChoose}
        maxSize={maxSize}
        disabled={blocked}
        invalid={invalid}
        loading={loading}
        onReject={onReject}
        onFiles={([next]) => {
          if (!next) return;
          if (crop) start(next);
          else setCurrent(next);
        }}
      >
        {image && brokenPreview !== image ? (
          <img
            key={image}
            data-slot="image-field-preview"
            src={image}
            alt={previewAlt}
            onError={() => setBrokenPreview(image)}
          />
        ) : (
          <span data-slot="image-field-empty">{image ? strings.imageLoadFailed : strings.imageDrop}</span>
        )}
      </Dropzone>
      {current && (
        <div data-slot="image-field-actions">
          {crop && (
            <Button size="sm" disabled={blocked || loading} onClick={() => start(current)}>
              {strings.imageCrop}
            </Button>
          )}
          <RemovePicture
            label={fill(strings.remove, { name: previewAlt })}
            disabled={blocked || Boolean(loading)}
            onRemove={() => {
              close();
              setCurrent(null);
            }}
            instead={chooseButton}
          />
        </div>
      )}
      {name &&
        (file ? (
          <input key="file" hidden type="file" name={name} ref={submitted} disabled={blocked} />
        ) : typeof current === 'string' ? (
          <input key="address" type="hidden" name={name} value={current} disabled={blocked} />
        ) : null)}
      {crop && (
        <Dialog
          title={strings.imageCrop}
          open={Boolean(opening)}
          finalFocus={focusBack}
          onOpenChange={(open) => {
            if (!open) close();
          }}
          footer={<DialogClose>{strings.cancel}</DialogClose>}
        >
          {cropSource && (
            <ImageCropper
              src={cropSource}
              shape={typeof crop === 'object' ? crop.shape : undefined}
              ratio={typeof crop === 'object' ? crop.ratio : undefined}
              disabled={busy}
              onCrop={(rect) => {
                void apply(rect);
              }}
            />
          )}
          <output data-slot="image-field-message">{error || (busy ? strings.loading : '')}</output>
        </Dialog>
      )}
    </div>
  );
}
