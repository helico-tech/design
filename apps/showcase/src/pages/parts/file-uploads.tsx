import {
  Attachment,
  AttachmentGroup,
  Banner,
  Button,
  Dialog,
  DialogClose,
  Dropzone,
  Progress,
  Stack,
  Text,
} from '@helico-tech/ui';
import * as React from 'react';
import { type Entry, fileNameKey, today } from '../../data/files';

interface Upload {
  folder: string;
  entry: Entry;
  status: 'uploading' | 'ready' | 'failed' | 'conflict';
  fail: boolean;
}

const number = new Intl.NumberFormat('en-GB');

export function useFileUploads(
  folder: string,
  entries: readonly Entry[],
  onFinish: (folder: string, files: readonly Entry[]) => void,
): { open: () => void; add: (files: File[]) => void; panel: React.ReactElement } {
  const [open, setOpen] = React.useState(false);
  const [queue, setQueue] = React.useState<Upload[]>([]);
  const [progress, setProgress] = React.useState(0);
  const serial = React.useRef(0);
  const add = (files: File[]): void => {
    const names = namesInFolder();
    const next = files.map((file, index): Upload => {
      const name = fileNameKey(file.name);
      const status = names.has(name) ? 'conflict' : 'uploading';
      names.add(name);
      return {
        folder,
        entry: { id: `upload-${++serial.current}`, name: file.name, changed: today, bytes: file.size },
        status,
        fail: files.length >= 200 && index === 100,
      };
    });
    setQueue((before) => [...before, ...next]);
    setOpen(true);
  };

  const complete = React.useEffectEvent((ready: readonly Upload[]) => {
    const byFolder = new Map<string, Entry[]>();
    for (const upload of ready) {
      if (upload.fail) continue;
      const files = byFolder.get(upload.folder) ?? [];
      files.push(upload.entry);
      byFolder.set(upload.folder, files);
    }
    for (const [id, files] of byFolder) onFinish(id, files);
  });
  React.useEffect(() => {
    const uploading = queue.filter(({ status }) => status === 'uploading');
    if (!uploading.length) return;
    let step = 0;
    const timer = setInterval(() => {
      step += 25;
      setProgress(step);
      if (step < 100) return;
      clearInterval(timer);
      complete(uploading);
      setQueue((before) =>
        before.map((item) =>
          item.status !== 'uploading'
            ? item
            : {
                ...item,
                status: item.fail ? 'failed' : 'ready',
              },
        ),
      );
      setProgress(0);
    }, 140);
    return () => clearInterval(timer);
  }, [queue]);

  const local = queue.filter((upload) => upload.folder === folder);
  const conflict = local.find(({ status }) => status === 'conflict');
  const failed = local.filter(({ status }) => status === 'failed');
  const done = local.filter(({ status }) => status === 'ready').length;
  const working = local.filter(({ status }) => status === 'uploading').length;

  function namesInFolder(): Set<string> {
    const names = new Set(entries.map(({ name }) => fileNameKey(name)));
    for (const upload of local) if (upload.status !== 'ready') names.add(fileNameKey(upload.entry.name));
    return names;
  }

  function resolve(keep: boolean): void {
    if (!conflict) return;
    const given = conflict.entry.name;
    const dot = given.lastIndexOf('.');
    const stem = dot > 0 ? given.slice(0, dot) : given;
    const extension = dot > 0 ? given.slice(dot) : '';
    const names = namesInFolder();
    let copy = 2;
    while (names.has(fileNameKey(`${stem} (${copy})${extension}`))) copy += 1;
    setQueue((before) =>
      keep
        ? before.map((item) =>
            item === conflict
              ? { ...item, entry: { ...item.entry, name: `${stem} (${copy})${extension}` }, status: 'uploading' }
              : item,
          )
        : before.filter((item) => item !== conflict),
    );
  }

  return {
    open: () => setOpen(true),
    add,
    panel: (
      <Dialog
        title={conflict ? 'A file with this name already exists' : 'Upload files'}
        description={conflict ? undefined : 'This is a demo. No file contents leave this browser.'}
        open={open}
        onOpenChange={setOpen}
        footer={
          conflict ? (
            <>
              <Button onClick={() => resolve(false)}>Skip this file</Button>
              <Button variant="primary" onClick={() => resolve(true)}>
                Keep both
              </Button>
            </>
          ) : (
            <DialogClose>Done</DialogClose>
          )
        }
      >
        {conflict ? (
          <Text>
            “{conflict.entry.name}” is already here. Keep both to upload a copy with a new name, without replacing the
            existing file.
          </Text>
        ) : (
          <Stack gap="md">
            <Dropzone multiple onFiles={add} buttonLabel="Choose files" />
            {working > 0 && (
              <Progress
                aria-label={`Uploading ${number.format(working)} ${working === 1 ? 'file' : 'files'}`}
                value={progress}
              />
            )}
            {local.length > 0 && (
              <Text render={<output />}>
                {number.format(done)} uploaded, {number.format(failed.length)} failed
              </Text>
            )}
            {failed.length > 0 && (
              <>
                <Banner tone="warning" title="The connection was interrupted">
                  Retry just the files that did not upload.
                </Banner>
                <AttachmentGroup aria-label="Failed uploads">
                  {failed.map(({ entry }) => (
                    <Attachment
                      key={entry.id}
                      name={entry.name}
                      size={entry.bytes}
                      status="failed"
                      onRetry={() => {
                        setQueue((before) =>
                          before.map((item) =>
                            item.entry.id === entry.id ? { ...item, status: 'uploading', fail: false } : item,
                          ),
                        );
                      }}
                    />
                  ))}
                </AttachmentGroup>
              </>
            )}
          </Stack>
        )}
      </Dialog>
    ),
  };
}
