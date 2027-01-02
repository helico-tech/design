import {
  Banner,
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  Dropzone,
  Item,
  ItemGroup,
  Progress,
  Stack,
  StatusBarItem,
  Text,
  VisuallyHidden,
} from '@helico-tech/ui';
import * as React from 'react';
import { type Entry, fileNameKey, type Folder, today } from '../../data/files';

interface Upload {
  folder: Folder;
  entry: Entry;
  status: 'uploading' | 'ready' | 'failed' | 'conflict';
  fail: boolean;
  started: number;
}

const duration = 1_600;
const number = new Intl.NumberFormat('en-GB');

export function useFileUploads(
  folder: Folder | undefined,
  contents: (folder: Folder) => readonly Entry[],
  onFinish: (folder: Folder, files: readonly Entry[]) => void,
): {
  open: () => void;
  add: (files: File[]) => void;
  reserves: (folder: Folder, name: string) => boolean;
  status: React.ReactNode;
  panel: React.ReactElement;
} {
  const [open, setOpen] = React.useState(false);
  const [queue, setQueue] = React.useState<Upload[]>([]);
  const [all, setAll] = React.useState(false);
  const [now, setNow] = React.useState(0);
  const pending = queue.filter(({ status }) => status !== 'ready');
  const conflicts = pending.filter(({ status }) => status === 'conflict');
  const conflict = conflicts[0];
  const failed = pending.filter(({ status }) => status === 'failed');
  const working = pending.filter(({ status }) => status === 'uploading');
  const done = queue.length - pending.length;
  const isUploading = working.length > 0;
  const canWrite = Boolean(folder && !folder.denied);

  function namesIn(destination: Folder): Set<string> {
    const names = new Set(contents(destination).map(({ name }) => fileNameKey(name)));
    for (const upload of pending) if (upload.folder === destination) names.add(fileNameKey(upload.entry.name));
    return names;
  }

  const add = (files: File[]): void => {
    if (!folder || folder.denied || !files.length) return;
    const names = namesIn(folder);
    const started = Date.now();
    const next = files.map((file, index): Upload => {
      const name = fileNameKey(file.name);
      const status = names.has(name) ? 'conflict' : 'uploading';
      names.add(name);
      return {
        folder,
        entry: { id: `upload-${crypto.randomUUID()}`, name: file.name, changed: today, bytes: file.size },
        status,
        fail: files.length >= 200 && index === 100,
        started,
      };
    });
    setNow(started);
    setQueue((before) => [...before, ...next]);
    setOpen(true);
  };

  const tick = React.useEffectEvent(() => {
    const time = Date.now();
    setNow(time);
    const completed = working.filter(({ started }) => time >= started + duration);
    if (!completed.length) return;
    const byFolder = new Map<Folder, Entry[]>();
    for (const upload of completed) {
      if (upload.fail) continue;
      const files = byFolder.get(upload.folder) ?? [];
      files.push(upload.entry);
      byFolder.set(upload.folder, files);
    }
    for (const [destination, files] of byFolder) onFinish(destination, files);
    const settled = new Set(completed);
    setQueue((before) =>
      before.map((item) => (settled.has(item) ? { ...item, status: item.fail ? 'failed' : 'ready' } : item)),
    );
  });
  React.useEffect(() => {
    if (!isUploading) return;
    const timer = setInterval(tick, 100);
    function warn(event: BeforeUnloadEvent): void {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', warn);
    };
  }, [isUploading]);

  function resolve(keep: boolean): void {
    if (!conflict) return;
    const affected = new Set(all ? conflicts : [conflict]);
    const taken = new Map<Folder, Set<string>>();
    const started = Date.now();
    const next: Upload[] = [];
    for (const item of queue) {
      if (!affected.has(item)) {
        next.push(item);
        continue;
      }
      if (!keep) continue;
      const names = taken.get(item.folder) ?? namesIn(item.folder);
      taken.set(item.folder, names);
      const given = item.entry.name;
      const dot = given.lastIndexOf('.');
      const stem = dot > 0 ? given.slice(0, dot) : given;
      const extension = dot > 0 ? given.slice(dot) : '';
      let copy = 2;
      while (names.has(fileNameKey(`${stem} (${copy})${extension}`))) copy += 1;
      const name = `${stem} (${copy})${extension}`;
      names.add(fileNameKey(name));
      next.push({ ...item, entry: { ...item.entry, name }, status: 'uploading', started });
    }
    setQueue(next);
    setNow(started);
    setAll(false);
  }

  const remove = (item: Upload): void => {
    setQueue((before) => before.filter((one) => one !== item));
    setAll(false);
  };
  const retry = (item: Upload): void => {
    const started = Date.now();
    setNow(started);
    setQueue((before) =>
      before.map((one) => (one === item ? { ...one, status: 'uploading', fail: false, started } : one)),
    );
  };
  const cancel = (): void => {
    setQueue((before) => before.filter(({ status }) => status === 'ready'));
    setAll(false);
  };
  const tally = `${number.format(done)} uploaded, ${number.format(failed.length)} failed, ${number.format(conflicts.length)} waiting`;
  const progress = isUploading
    ? Math.floor(
        (working.reduce((sum, { started }) => sum + Math.min(1, Math.max(0, (now - started) / duration)), 0) * 100) /
          working.length,
      )
    : 0;
  const say = queue.length ? `${isUploading ? `Uploading ${number.format(working.length)}. ` : ''}${tally}` : '';

  return {
    open: () => setOpen(true),
    add,
    reserves: (destination, name) =>
      pending.some((one) => one.folder === destination && fileNameKey(one.entry.name) === name),
    status: queue.length > 0 && (
      <StatusBarItem
        onClick={() => setOpen(true)}
        aria-label={`Uploads: ${isUploading ? `${progress}% · ` : ''}${tally}`}
      >
        {isUploading ? `${progress}% · ` : ''}
        {tally}
      </StatusBarItem>
    ),
    panel: (
      <>
        {!open && (
          <VisuallyHidden>
            <output>{say}</output>
          </VisuallyHidden>
        )}
        <Dialog
          title={conflict ? 'A file with this name already exists' : 'Upload files'}
          description={conflict ? undefined : 'This is a demo. No file contents leave this browser.'}
          open={open}
          onOpenChange={setOpen}
          footer={
            <Stack direction="row" wrap gap="sm">
              <DialogClose>{pending.length > 0 ? 'Hide uploads' : 'Done'}</DialogClose>
              {pending.length > 0 && <Button onClick={cancel}>Cancel all</Button>}
            </Stack>
          }
        >
          <Stack gap="md">
            {conflict ? (
              <Stack gap="sm">
                <Text>
                  “{conflict.entry.name}” is already in {conflict.folder.name}. Keep both to upload a copy with a new
                  name, without replacing the existing file.
                </Text>
                {conflicts.length > 1 && (
                  <Checkbox
                    checked={all}
                    onCheckedChange={setAll}
                    label={`Do the same for the other ${number.format(conflicts.length - 1)}`}
                  />
                )}
                <Stack direction="row" wrap gap="sm">
                  <Button onClick={() => remove(conflict)} aria-label={`Remove ${conflict.entry.name}`}>
                    Remove
                  </Button>
                  {all && <Button onClick={() => resolve(false)}>Skip these files</Button>}
                  <Button variant="primary" onClick={() => resolve(true)}>
                    Keep both
                  </Button>
                </Stack>
              </Stack>
            ) : (
              canWrite && <Dropzone multiple onFiles={add} buttonLabel="Choose files" />
            )}
            {isUploading && <Progress aria-label="Upload progress" value={progress} />}
            <Text render={<output />}>{say}</Text>
            {failed.length > 0 && (
              <>
                <Banner tone="warning" title="The connection was interrupted" live={false}>
                  Retry just the files that did not upload.
                </Banner>
                <ItemGroup aria-label="Failed uploads">
                  {failed.map((item) => (
                    <Item
                      key={item.entry.id}
                      title={item.entry.name}
                      description={item.folder.name}
                      actions={
                        <Stack direction="row" wrap gap="xs">
                          <Button size="sm" aria-label={`Retry ${item.entry.name}`} onClick={() => retry(item)}>
                            Retry
                          </Button>
                          <Button size="sm" aria-label={`Remove ${item.entry.name}`} onClick={() => remove(item)}>
                            Remove
                          </Button>
                        </Stack>
                      }
                    />
                  ))}
                </ItemGroup>
              </>
            )}
          </Stack>
        </Dialog>
      </>
    ),
  };
}
