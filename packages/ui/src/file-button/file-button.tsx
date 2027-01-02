'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { useDisabled } from '../core/disabled-context';
import { useFormReset } from '../core/use-form-reset';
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
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const previous = React.useRef<FileList | null>(null);
  const setFileInput = React.useCallback(
    (node: HTMLInputElement | null) => {
      setInput(node);
      if (typeof inputRef === 'function') return inputRef(node);
      if (inputRef) inputRef.current = node;
    },
    [inputRef],
  );
  useFormReset(input, () => {
    previous.current = null;
  });
  React.useEffect(() => {
    if (!input) return;
    const restore = (): void => {
      if (previous.current) input.files = previous.current;
      previous.current = null;
    };
    input.addEventListener('cancel', restore);
    return () => input.removeEventListener('cancel', restore);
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
          previous.current = input.files;
          input.value = '';
          input.click();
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
        onChange={(event) => {
          previous.current = null;
          const files = Array.from(event.currentTarget.files ?? []);
          if (files.length) onFiles?.(files);
        }}
      />
    </span>
  );
}
