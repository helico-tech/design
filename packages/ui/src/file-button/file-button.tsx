'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { useDisabled } from '../core/disabled-context';
import { useFormReset } from '../core/use-form-reset';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';

export interface FileButtonProps extends Omit<ButtonProps, 'type' | 'name' | 'value'> {
  accept?: string;
  multiple?: boolean;
  /** Lets the chooser select a directory and gives each file a webkitRelativePath. */
  folder?: boolean;
  /** Name of the native file input, not the button. */
  name?: string;
  /** ID of the form when the input is outside it. */
  form?: string;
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
  onFiles,
  onClick,
  disabled,
  loading,
  children,
  ...props
}: FileButtonProps): React.ReactElement {
  const { strings } = useDesign();
  const blocked = useDisabled(disabled);
  const [input, setFileInput] = useOwnElement(inputRef);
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
    input.addEventListener('cancel', restore);
    input.addEventListener('change', change);
    return () => {
      input.removeEventListener('cancel', restore);
      input.removeEventListener('change', change);
    };
  }, [input]);
  return (
    <span data-slot="file-button">
      <Button
        {...props}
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
        {children ?? strings.chooseFiles}
      </Button>
      <input
        hidden
        data-slot="file-button-input"
        type="file"
        ref={setFileInput}
        name={name}
        form={form}
        accept={accept}
        multiple={multiple || folder}
        webkitdirectory={folder || undefined}
        disabled={blocked}
      />
    </span>
  );
}
