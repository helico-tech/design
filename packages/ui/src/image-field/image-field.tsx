'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { Button } from '../button/button';
import { useDisabled } from '../core/disabled-context';
import { FieldMessage } from '../core/field-message/field-message';
import { useFocusAfterRemoval } from '../core/focus';
import { fill } from '../core/locale';
import { useFormValue } from '../core/use-controlled';
import { useFormReset } from '../core/use-form-reset';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { Dialog, DialogClose } from '../dialog/dialog';
import { Dropzone, type FileRejection } from '../dropzone/dropzone';
import { FieldContext, useFieldControl } from '../field/field-context';
import { cropImage, type CropRect, type CropShape, ImageCropper } from '../image-cropper/image-cropper';

export type ImageValue = File | string | null;

export interface ImageFieldProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue'> {
  value?: ImageValue;
  defaultValue?: ImageValue;
  onValueChange?: (value: ImageValue) => void;
  onReject?: (rejected: FileRejection[]) => void;
  name?: string;
  required?: boolean;
  alt?: string;
  shape?: 'square' | 'circle' | 'wide';
  /** Crop a chosen picture before committing it. PNG is the default output and preserves circular transparency. */
  crop?:
    | boolean
    | { shape?: CropShape; ratio?: number; type?: 'image/png' | 'image/jpeg' | 'image/webp'; quality?: number };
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
  const { strings } = useDesign();
  const part = useFocusAfterRemoval<HTMLSpanElement>(undefined, instead);
  return (
    <span data-slot="image-field-remove" ref={part}>
      <Button size="sm" disabled={disabled} onClick={onRemove} aria-label={label}>
        {strings.imageRemove}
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
  required,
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
  const [current, setCurrent, reset] = useFormValue<ImageValue>(value, defaultValue, null, onValueChange);
  const field = useFieldControl('button', undefined, true, () => current);
  const blocked = useDisabled(disabled || field?.disabled);
  const formName = field?.formName ?? name;
  const [element, attach] = useOwnElement(ref);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState<{ base: ImageValue; source: NonNullable<ImageValue> }>();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [brokenPreview, setBrokenPreview] = React.useState<string>();
  const request = React.useRef<object | null>(null);
  const submitted = React.useRef<HTMLInputElement>(null);
  const focusBack = React.useRef<HTMLElement | null>(null);
  const opening = open && pending?.base === current && !blocked && !loading && crop ? pending : undefined;
  const image = useObjectUrl(current);
  const cropSource = useObjectUrl(pending?.source ?? null);
  const file = current && typeof current !== 'string' ? current : null;
  const chooseButton = (): HTMLElement | null => element?.querySelector('[data-slot="file-button"] button') ?? null;

  if (open && !opening) {
    setOpen(false);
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
  React.useLayoutEffect(syncFile, [file, formName]);
  const close = (): void => {
    request.current = null;
    setOpen(false);
  };
  useFormReset(element, () => {
    close();
    reset();
    syncFile();
  });
  const start = (source: NonNullable<ImageValue>, from = chooseButton()): void => {
    if (blocked || loading) return;
    request.current = null;
    setBusy(false);
    setError('');
    focusBack.current = from;
    setPending({ base: current, source });
    setOpen(true);
  };
  const apply = async (rect: CropRect): Promise<void> => {
    if (!opening || !cropSource || request.current) return;
    const running = {};
    request.current = running;
    setBusy(true);
    setError('');
    try {
      const result = await cropImage(opening.source, rect, typeof crop === 'object' ? crop : undefined);
      if (request.current !== running) return;

      const base = (typeof opening.source === 'string' ? 'picture' : opening.source.name).replace(/\.[^.]*$/, '');
      const suffix = result.type === 'image/jpeg' ? 'jpg' : result.type === 'image/webp' ? 'webp' : 'png';
      const cropped = new File([result], base + '.' + suffix, { type: result.type });
      if (maxSize !== undefined && result.size > maxSize) {
        request.current = null;
        setBusy(false);
        setError(strings.fileRejectSize);
        onReject?.([{ file: cropped, reason: 'size', message: strings.fileRejectSize }]);
        return;
      }
      close();
      setCurrent(cropped);
    } catch {
      if (request.current !== running) return;
      request.current = null;
      setBusy(false);
      setError(strings.imageCropFailed);
    }
  };

  const linkedButton = React.useId();
  const messageId = React.useId();
  const chooserText = current ? strings.imageReplace : strings.imageChoose;
  const previewAlt = alt ?? (file ? file.name : strings.imagePreview);
  const drawDropzone = (isInvalid: boolean): React.ReactElement => (
    <BaseField.Root
      render={() => (
        <FieldContext value={null}>
          {field?.labelId && (
            <span id={linkedButton} data-visually-hidden="">
              {chooserText}
            </span>
          )}
          <Dropzone
            aria-label={props['aria-label']}
            aria-labelledby={field?.labelId ? field.labelId + ' ' + linkedButton : props['aria-labelledby']}
            aria-describedby={props['aria-describedby'] ?? field?.describedBy}
            accept="image/*,.jpg,.jpeg,.png,.gif,.webp,.heic,.avif,.svg"
            buttonLabel={chooserText}
            maxSize={maxSize}
            disabled={blocked}
            invalid={invalid || isInvalid}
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
        </FieldContext>
      )}
    />
  );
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
      {field ? (
        <BaseField.Validity>{({ validity }) => drawDropzone(validity.valid === false)}</BaseField.Validity>
      ) : (
        drawDropzone(false)
      )}
      {current && (
        <div data-slot="image-field-actions">
          {crop && (
            <Button size="sm" disabled={blocked || loading} onClick={(event) => start(current, event.currentTarget)}>
              {strings.imageCrop}
            </Button>
          )}
          <RemovePicture
            label={fill(strings.remove, { name: file?.name ?? (previewAlt || strings.imagePreview) })}
            disabled={blocked || Boolean(loading)}
            onRemove={() => {
              close();
              setCurrent(null);
            }}
            instead={chooseButton}
          />
        </div>
      )}
      {(formName || field || required) && (
        <BaseField.Control
          name={formName}
          value={file?.name ?? (typeof current === 'string' ? current : '')}
          tabIndex={-1}
          aria-hidden="true"
          data-visually-hidden=""
          required={required ?? field?.required}
          disabled={blocked}
          onFocus={() => chooseButton()?.focus()}
          render={(control) => <input {...control} name={file ? undefined : formName} />}
        />
      )}
      {formName && file && <input hidden type="file" name={formName} ref={submitted} disabled={blocked} />}
      {crop && (
        <Dialog
          title={strings.imageCrop}
          open={Boolean(opening)}
          finalFocus={focusBack}
          onOpenChange={(next) => {
            if (!next) close();
          }}
          onOpenChangeComplete={(next) => {
            if (!next && !opening) {
              setPending(undefined);
              setBusy(false);
              setError('');
            }
          }}
          footer={<DialogClose>{strings.cancel}</DialogClose>}
        >
          {cropSource && (
            <ImageCropper
              src={cropSource}
              shape={typeof crop === 'object' ? crop.shape : undefined}
              ratio={typeof crop === 'object' ? crop.ratio : undefined}
              disabled={busy || !opening}
              onLoadError={() => {
                if (opening && typeof opening.source !== 'string')
                  onReject?.([{ file: opening.source, reason: 'decode', message: strings.imageLoadFailed }]);
              }}
              onCrop={(rect) => {
                void apply(rect);
              }}
            />
          )}
          <output data-slot="image-field-message">{busy ? strings.loading : ''}</output>
          <FieldMessage id={messageId} text={error} obstacle={error} />
        </Dialog>
      )}
    </div>
  );
}
