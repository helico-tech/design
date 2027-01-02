'use client';

import * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FileButton } from '../file-button/file-button';

export interface FileRejection {
  file: File;
  reason: 'type' | 'size' | 'count';
  message: string;
}

export interface DropzoneProps extends Omit<React.ComponentProps<'div'>, 'onDrop' | 'onPaste'> {
  accept?: string;
  /** Largest file in bytes. This is feedback, not a substitute for server validation. */
  maxSize?: number;
  multiple?: boolean;
  name?: string;
  scope?: 'area' | 'page';
  size?: ControlSize;
  disabled?: boolean;
  invalid?: boolean;
  loading?: boolean;
  buttonLabel?: string;
  onFiles?: (files: File[]) => void;
  onReject?: (rejected: FileRejection[]) => void;
}

const rejectLabels = { type: 'fileRejectType', size: 'fileRejectSize', count: 'fileRejectCount' } as const;

const filesOver = (data: DataTransfer | null): boolean => data?.types.includes('Files') ?? false;

const owns = (event: React.SyntheticEvent): boolean =>
  event.target instanceof Node && event.currentTarget.contains(event.target) && !event.defaultPrevented;

function putFiles(input: HTMLInputElement, accepted: File[]): void {
  const data = new DataTransfer();
  for (const file of accepted) data.items.add(file);
  input.files = data.files;
}

function matches(file: File, accept?: string): boolean {
  const pattern = accept
    ?.toLowerCase()
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return (
    !pattern?.length ||
    pattern.some((part) =>
      part.startsWith('.')
        ? file.name.toLowerCase().endsWith(part)
        : part.endsWith('/*')
          ? file.type.toLowerCase().startsWith(part.slice(0, -1))
          : file.type.toLowerCase() === part,
    )
  );
}

/** Drop, paste while focused here, or open the native chooser. */
export function Dropzone({
  accept,
  maxSize,
  multiple,
  name,
  scope = 'area',
  size,
  disabled,
  invalid,
  loading,
  buttonLabel,
  onFiles,
  onReject,
  children,
  ...props
}: DropzoneProps): React.ReactElement {
  const { strings } = useDesign();
  const controlSize = useControlSize(size);
  const blocked = useDisabled(disabled);
  const depth = React.useRef(0);
  const latest = React.useRef<File[]>([]);
  const [target, setTarget] = React.useState(false);
  const [error, setError] = React.useState('');
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  useFormReset(input, () => {
    latest.current = [];
    setError('');
  });

  const take = (files: File[]): void => {
    if (blocked || loading || !files.length) return;
    const rejected: FileRejection[] = [];
    const accepted: File[] = [];
    for (const file of files) {
      const reason = !matches(file, accept)
        ? 'type'
        : maxSize !== undefined && file.size > maxSize
          ? 'size'
          : !multiple && accepted.length
            ? 'count'
            : undefined;
      if (reason) rejected.push({ file, reason, message: strings[rejectLabels[reason]] });
      else accepted.push(file);
    }
    if (accepted.length) latest.current = accepted;
    if (input) putFiles(input, latest.current);
    setError(rejected.map(({ file, message }) => file.name + ': ' + message).join(' '));
    if (rejected.length) onReject?.(rejected);
    if (accepted.length) onFiles?.(accepted);
  };

  const enter = (data: DataTransfer | null): void => {
    if (!filesOver(data) || blocked || loading) return;
    depth.current++;
    setTarget(true);
  };
  const clear = (): void => {
    depth.current = 0;
    setTarget(false);
  };
  const leave = (): void => {
    if (--depth.current <= 0) clear();
  };
  const drop = (event: DragEvent | React.DragEvent): void => {
    clear();
    if (!filesOver(event.dataTransfer)) return;
    event.preventDefault();
    take(Array.from(event.dataTransfer?.files ?? []));
  };

  const onPageDrop = React.useEffectEvent(drop);
  const onPageEnter = React.useEffectEvent(enter);
  const onPageLeave = React.useEffectEvent(leave);
  React.useEffect(() => {
    if (scope !== 'page' || blocked || loading) return;
    const doc = input?.ownerDocument;
    if (!doc) return;
    const readEnter = (event: DragEvent): void => onPageEnter(event.dataTransfer);
    const readOver = (event: DragEvent): void => {
      if (filesOver(event.dataTransfer)) event.preventDefault();
    };
    const readLeave = (): void => onPageLeave();
    const readDrop = (event: DragEvent): void => {
      if (!event.defaultPrevented) onPageDrop(event);
      else clear();
    };
    doc.addEventListener('dragenter', readEnter);
    doc.addEventListener('dragover', readOver);
    doc.addEventListener('dragleave', readLeave);
    doc.addEventListener('drop', readDrop);
    doc.defaultView?.addEventListener('blur', clear);
    return () => {
      doc.removeEventListener('dragenter', readEnter);
      doc.removeEventListener('dragover', readOver);
      doc.removeEventListener('dragleave', readLeave);
      doc.removeEventListener('drop', readDrop);
      doc.defaultView?.removeEventListener('blur', clear);
    };
  }, [scope, blocked, loading, input]);

  const isTarget = target && !blocked && !loading;
  return (
    <div
      {...props}
      data-slot="dropzone"
      data-scope={scope}
      data-size={controlSize}
      data-target={isTarget ? '' : undefined}
      data-disabled={blocked ? '' : undefined}
      data-invalid={invalid || error ? '' : undefined}
      onDragEnter={(event) => {
        props.onDragEnter?.(event);
        if (scope === 'area' && owns(event)) enter(event.dataTransfer);
      }}
      onDragLeave={(event) => {
        props.onDragLeave?.(event);
        if (scope === 'area' && owns(event) && filesOver(event.dataTransfer)) leave();
      }}
      onDragOver={(event) => {
        props.onDragOver?.(event);
        if (scope === 'area' && owns(event) && filesOver(event.dataTransfer)) event.preventDefault();
      }}
      onDrop={(event) => {
        if (scope === 'area' && owns(event)) drop(event);
      }}
      onPaste={(event) => {
        if (!owns(event) || blocked || loading || !event.clipboardData.files.length) return;
        event.preventDefault();
        take(Array.from(event.clipboardData.files));
      }}
    >
      {scope === 'page' ? (
        <div data-slot="dropzone-page" hidden={!isTarget}>
          {children ?? strings.dropFiles}
        </div>
      ) : (
        <div data-slot="dropzone-instructions">{children ?? strings.dropFiles}</div>
      )}
      <FileButton
        inputRef={setInput}
        accept={accept}
        multiple={multiple}
        name={name}
        onFiles={take}
        disabled={blocked}
        loading={loading}
        size={controlSize}
      >
        {buttonLabel}
      </FileButton>
      <output data-slot="dropzone-message">{error}</output>
    </div>
  );
}
