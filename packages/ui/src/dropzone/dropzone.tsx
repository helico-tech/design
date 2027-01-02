'use client';

import * as React from 'react';
import { type ControlSize, useControlSize } from '../core/control-size';
import { useDisabled } from '../core/disabled-context';
import { useFormReset } from '../core/use-form-reset';
import { useDesign } from '../design/provider';
import { FieldContext } from '../field/field-context';
import { FileButton, FileInput } from '../file-button/file-button';
import { useOwnElement } from '../core/use-own-element';
import { kindFromExtension } from '../file-icon/file-icon';

export interface FileRejection {
  file: File;
  reason: 'type' | 'size' | 'count' | 'folder' | 'decode';
  message: string;
}

export interface DropzoneProps extends Omit<React.ComponentProps<'div'>, 'onDrop' | 'onPaste'> {
  accept?: string;
  /** Largest file in bytes. This is feedback, not a substitute for server validation. */
  maxSize?: number;
  multiple?: boolean;
  /** Lets people choose or drop directories. Each file retains its path relative to the selected directory's parent. */
  folder?: boolean;
  /** The native input sends the last accepted batch, not a queue of earlier batches. */
  name?: string;
  required?: boolean;
  /**
   * `page` takes what people drop anywhere on the page, and is only there while files hang over it. It has no button, so the
   * page shows one, or nobody can choose files with the keyboard: a `FileButton` with the same `onFiles`, or a button that
   * calls `inputRef.current.click()`.
   */
  scope?: 'area' | 'page';
  /** The field of the browser, which nobody sees. `click()` opens the chooser, with the rules of this dropzone. */
  inputRef?: React.Ref<HTMLInputElement>;
  size?: ControlSize;
  disabled?: boolean;
  invalid?: boolean;
  loading?: boolean;
  buttonLabel?: string;
  onFiles?: (files: File[]) => void;
  onReject?: (rejected: FileRejection[]) => void;
}

const rejectLabels = {
  type: 'fileRejectType',
  size: 'fileRejectSize',
  count: 'fileRejectCount',
  folder: 'fileRejectFolder',
} as const;
const filesOver = (data: DataTransfer | null): boolean => data?.types.includes('Files') ?? false;
const owns = (event: React.SyntheticEvent): boolean =>
  event.target instanceof Node && event.currentTarget.contains(event.target) && !event.defaultPrevented;

function putFiles(input: HTMLInputElement, accepted: File[]): void {
  const data = new DataTransfer();
  for (const file of accepted) data.items.add(file);
  input.files = data.files;
}

const mimeGroup = {
  picture: 'image',
  video: 'video',
  sound: 'audio',
  font: 'font',
  text: 'text',
  code: 'text',
} as const;

function matches(file: File, accept?: string): boolean {
  const patterns = accept
    ?.toLowerCase()
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return (
    !patterns?.length ||
    patterns.some((part) => {
      if (part === '*' || part === '*/*') return true;
      if (part.startsWith('.')) return name.endsWith(part);
      if (part.endsWith('/*')) {
        if (type) return type.startsWith(part.slice(0, -1));
        const kind = kindFromExtension(name);
        return (
          kind !== undefined &&
          Object.hasOwn(mimeGroup, kind) &&
          mimeGroup[kind as keyof typeof mimeGroup] === part.slice(0, -2)
        );
      }
      return type === part;
    })
  );
}

type FileDrop = { file: File; directory?: FileSystemDirectoryEntry };

function dropped(data: DataTransfer): FileDrop[] {
  const entries = Array.from(data.items).filter((item) => item.kind === 'file');
  if (!entries.length) return Array.from(data.files, (file) => ({ file }));
  return entries.flatMap((item, index) => {
    const entry = item.webkitGetAsEntry?.();
    const file = item.getAsFile() ?? data.files[index];
    if (entry?.isDirectory)
      return [{ file: file ?? new File([], entry.name), directory: entry as FileSystemDirectoryEntry }];
    return file ? [{ file }] : [];
  });
}

async function directoryFiles(entry: FileSystemDirectoryEntry): Promise<File[]> {
  const reader = entry.createReader();
  const files: File[] = [];
  let batch: FileSystemEntry[];
  do {
    // Chromium reads a directory in batches; only an empty batch is the end.
    // oxlint-disable-next-line no-await-in-loop -- The same reader cannot be read in parallel.
    batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    // oxlint-disable-next-line no-await-in-loop -- Finish this batch before requesting another one.
    const children = await Promise.all(
      batch.map(async (child): Promise<File[]> => {
        if (child.isDirectory) return directoryFiles(child as FileSystemDirectoryEntry);
        const file = await new Promise<File>((resolve, reject) => (child as FileSystemFileEntry).file(resolve, reject));
        if (!file.webkitRelativePath)
          Object.defineProperty(file, 'webkitRelativePath', {
            value: child.fullPath?.replace(/^\//, '') ?? entry.name + '/' + file.name,
          });
        return [file];
      }),
    );
    for (const group of children) for (const file of group) files.push(file);
  } while (batch.length);
  return files;
}

/** Drop, paste while focused here, or open the native chooser. For a whole page see `scope`. */
export function Dropzone({
  accept,
  maxSize,
  multiple,
  folder,
  name,
  required,
  scope = 'area',
  inputRef,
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
  const field = React.useContext(FieldContext);
  const blocked = useDisabled(disabled || field?.disabled);
  const depth = React.useRef(0);
  const sequence = React.useRef(0);
  const latest = React.useRef<File[]>([]);
  const writing = React.useRef(false);
  const [target, setTarget] = React.useState(false);
  const [error, setError] = React.useState('');
  const [input, setInput] = useOwnElement(inputRef);
  useFormReset(input, () => {
    sequence.current++;
    latest.current = [];
    setError('');
  });
  React.useLayoutEffect(
    () => () => {
      sequence.current++;
    },
    [blocked, loading, scope],
  );

  const rejectedFile = (file: File, reason: keyof typeof rejectLabels): FileRejection => ({
    file,
    reason,
    message: strings[rejectLabels[reason]],
  });
  const take = (files: File[], refused: FileRejection[] = [], fromChooser = false): void => {
    if (blocked || loading || !(files.length || refused.length)) return;
    const rejected = [...refused];
    const accepted: File[] = [];
    for (const file of files) {
      const reason = !matches(file, accept)
        ? 'type'
        : maxSize !== undefined && file.size > maxSize
          ? 'size'
          : !multiple && !folder && accepted.length
            ? 'count'
            : undefined;
      if (reason) rejected.push(rejectedFile(file, reason));
      else accepted.push(file);
    }
    if (accepted.length) latest.current = accepted;
    if (input) {
      putFiles(input, latest.current);
      if (!fromChooser && accepted.length) {
        writing.current = true;
        try {
          input.dispatchEvent(new Event('change', { bubbles: true }));
        } finally {
          writing.current = false;
        }
      }
    }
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
  const drop = (event: DragEvent | React.DragEvent, acceptHere = true): void => {
    clear();
    const data = event.dataTransfer;
    if (!data || !filesOver(data)) return;
    event.preventDefault();
    if (!acceptHere || blocked || loading) return;
    const request = ++sequence.current;
    const entries = dropped(data);
    if (folder && entries.some((entry) => entry.directory)) {
      void Promise.all(
        entries.map(async ({ file, directory }) => {
          try {
            return { files: directory ? await directoryFiles(directory) : [file] };
          } catch {
            return { files: [], rejection: rejectedFile(file, 'folder') };
          }
        }),
      ).then((resolved) => {
        if (sequence.current !== request) return;
        take(
          resolved.flatMap(({ files }) => files),
          resolved.flatMap(({ rejection }) => (rejection ? [rejection] : [])),
        );
      });
    } else
      take(
        entries.flatMap(({ file, directory }) => (directory ? [] : [file])),
        entries.flatMap(({ file, directory }) => (directory ? [rejectedFile(file, 'folder')] : [])),
      );
  };

  const onPageDrop = React.useEffectEvent(drop);
  const onPageEnter = React.useEffectEvent(enter);
  const onPageLeave = React.useEffectEvent(leave);
  React.useEffect(() => {
    const doc = input?.ownerDocument;
    if (scope !== 'page' || !doc) return;
    // Base UI marks the background aria-hidden and does not set aria-modal on the popup.
    const modal = (): boolean =>
      Boolean(
        doc.querySelector('[role="dialog"]:not([hidden]), [role="alertdialog"]:not([hidden]), [aria-modal="true"]'),
      );
    const readEnter = (event: DragEvent): void => {
      if (!modal()) onPageEnter(event.dataTransfer);
    };
    const readOver = (event: DragEvent): void => {
      if (filesOver(event.dataTransfer)) event.preventDefault();
    };
    const readLeave = (): void => onPageLeave();
    const readDrop = (event: DragEvent): void => {
      if (!event.defaultPrevented) onPageDrop(event, !modal());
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
  }, [scope, input]);

  const isTarget = target && !blocked && !loading;
  const messageId = React.useId();
  const wrong = invalid || field?.invalid || !!error;
  const chooser = {
    inputRef: setInput,
    accept,
    multiple,
    folder,
    name,
    required,
    loading,
    onFiles: (files: File[]) => {
      if (writing.current) return;
      sequence.current++;
      take(files, [], true);
    },
  };
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- The keyboard focuses the real chooser directly.
    <div
      {...props}
      role={props.role ?? (scope === 'area' ? 'group' : undefined)}
      aria-disabled={blocked || undefined}
      data-slot="dropzone"
      data-scope={scope}
      data-size={controlSize}
      data-target={isTarget ? '' : undefined}
      data-disabled={blocked ? '' : undefined}
      data-invalid={wrong ? '' : undefined}
      onClick={(event) => {
        props.onClick?.(event);
        if (
          !blocked &&
          !loading &&
          owns(event) &&
          event.target instanceof Element &&
          !event.target.closest('button, input, textarea, select, a, [contenteditable], [tabindex]')
        ) {
          event.currentTarget.querySelector('button')?.focus();
        }
      }}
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
        if (
          !owns(event) ||
          blocked ||
          loading ||
          !event.clipboardData.files.length ||
          (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]'))
        )
          return;
        event.preventDefault();
        sequence.current++;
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
      {scope === 'page' ? (
        <FileInput {...chooser} disabled={blocked} />
      ) : (
        <FileButton
          {...chooser}
          aria-label={props['aria-label']}
          aria-labelledby={props['aria-labelledby']}
          aria-invalid={wrong || undefined}
          aria-describedby={
            [props['aria-describedby'], error ? messageId : undefined].filter(Boolean).join(' ') || undefined
          }
          disabled={blocked}
          size={controlSize}
        >
          {buttonLabel}
        </FileButton>
      )}
      <output id={messageId} data-slot="dropzone-message">
        {error}
      </output>
    </div>
  );
}
