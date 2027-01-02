'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { useDisabled } from '../core/disabled-context';
import { useFormReset } from '../core/use-form-reset';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';

export interface FileButtonProps extends Omit<ButtonProps, 'type' | 'name' | 'value'> {
  accept?: string;
  multiple?: boolean;
  /** Lets the chooser select a directory and gives each file a webkitRelativePath. */
  folder?: boolean;
  /** Name of the native file input, not the button. */
  name?: string;
  /** ID of the form when the input is outside it. */
  form?: string;
  required?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
  onFiles?: (files: File[]) => void;
}

function showChooser(input: HTMLInputElement): void {
  input.value = '';
  input.click();
}

/** Opens the browser's file chooser. It does not read or upload the files. */
export function FileButton({
  accept,
  multiple,
  folder,
  name,
  form,
  inputRef,
  required,
  ref,
  onFiles,
  onClick,
  disabled,
  loading,
  children,
  ...props
}: FileButtonProps): React.ReactElement {
  const { strings } = useDesign();
  const [input, setFileInput] = useOwnElement(inputRef);
  const field = useFieldControl('button', undefined, true, () => {
    const files = Array.from(input?.files ?? []);
    return multiple || folder ? files : (files[0] ?? null);
  });
  const blocked = useDisabled(disabled || field?.disabled);
  const [button, setButton] = useOwnElement(ref);
  const labelId = React.useId();
  const describedBy = [field?.describedBy, props['aria-describedby']].filter(Boolean).join(' ') || undefined;
  const previous = React.useRef<File[] | null>(null);
  const chosen = React.useEffectEvent((files: File[]) => {
    if (!blocked && files.length) onFiles?.(files);
  });
  useFormReset(input, () => {
    previous.current = null;
  });
  React.useEffect(() => {
    if (!input) return;
    const restore = (): void => {
      if (previous.current) {
        const saved = new DataTransfer();
        for (const file of previous.current) saved.items.add(file);
        input.files = saved.files;
      }
      previous.current = null;
    };
    const change = (): void => {
      previous.current = null;
      chosen(Array.from(input.files ?? []));
    };
    const stopClick = (event: Event): void => event.stopPropagation();
    input.addEventListener('click', stopClick);
    input.addEventListener('cancel', restore);
    input.addEventListener('change', change);
    return () => {
      input.removeEventListener('click', stopClick);
      input.removeEventListener('cancel', restore);
      input.removeEventListener('change', change);
    };
  }, [input]);
  return (
    <span data-slot="file-button">
      <Button
        {...props}
        ref={setButton}
        aria-labelledby={
          props['aria-labelledby'] ??
          (field?.labelId && !props['aria-label'] ? field.labelId + ' ' + labelId : undefined)
        }
        aria-describedby={describedBy}
        aria-invalid={props['aria-invalid'] ?? field?.invalid}
        type="button"
        disabled={blocked}
        loading={loading}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !input || blocked || loading) return;
          previous.current = Array.from(input.files ?? []);
          showChooser(input);
        }}
      >
        <span id={labelId}>{children ?? strings.chooseFiles}</span>
      </Button>
      <BaseField.Control
        data-slot="file-button-input"
        type="file"
        ref={(node) => setFileInput(node instanceof HTMLInputElement ? node : null)}
        name={name}
        form={form}
        accept={accept}
        multiple={multiple || folder}
        render={(control) => <input {...control} {...(folder ? { webkitdirectory: '' } : {})} />}
        disabled={blocked}
        required={required ?? field?.required}
        tabIndex={-1}
        aria-hidden="true"
        data-visually-hidden=""
        onFocus={() => button?.focus()}
      />
    </span>
  );
}
