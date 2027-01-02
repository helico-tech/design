import {
  Button,
  type DesignDefinition,
  Dialog,
  type IdSet,
  only,
  QuickLook,
  type QuickLookProps,
  TextField,
} from '@helico-tech/ui';
import { CollectionGrid, List, Listbox } from '@helico-tech/ui/list';
import { DataTable } from '@helico-tech/ui/table';
import { Tree } from '@helico-tech/ui/tree';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

interface File {
  id: string;
  name: string;
}
const files: File[] = Array.from({ length: 9 }, (_, index) => ({ id: `f${index}`, name: `File ${index}` }));
const getKey = ({ id }: File): string => id;
const getName = ({ name }: File): string => name;
const renderItem = ({ name }: File): { title: string } => ({ title: name });

function Look<Data>({ children, ...props }: Partial<QuickLookProps<File, Data>>): React.ReactElement {
  return (
    <QuickLook<File, Data>
      items={files}
      getKey={getKey}
      getName={getName}
      renderPreview={({ name }) => <p>Preview of {name}</p>}
      {...props}
    >
      <div style={{ width: 440 }}>{children}</div>
    </QuickLook>
  );
}
const lists = {
  CollectionGrid: (
    <CollectionGrid
      label="Files"
      items={files}
      getKey={getKey}
      getName={getName}
      renderItem={() => ({ media: '' })}
      selectionMode="multiple"
    />
  ),
  List: <List label="Files" items={files} getKey={getKey} renderItem={renderItem} selectionMode="multiple" />,
  Tree: (
    <Tree
      label="Files"
      items={files}
      getKey={getKey}
      getName={getName}
      renderItem={renderItem}
      getChildren={() => null}
      selectionMode="multiple"
    />
  ),
  DataTable: (
    <DataTable label="Files" rows={files} getRowId={getKey} columns={[{ id: 'name', header: 'Name', cell: getName }]} />
  ),
};
const preview = (): string | undefined => document.querySelector('[data-slot="quick-look-preview"] p')?.textContent;
const isOpen = (): boolean => document.querySelector('[data-open] [data-slot="quick-look"]') !== null;
const focused = (): string | undefined => document.activeElement?.textContent;
const chosen = (): (string | null)[] =>
  [...document.querySelectorAll('[aria-selected="true"]')].map((one) => one.textContent);

describe.each(designs)('QuickLook in $id', (design) => {
  test.each(Object.entries(lists))(
    'opens from a %s with the space bar, and the list goes along',
    async (kind, list) => {
      await renderIn(design, <Look>{list}</Look>);
      await pressTab();
      expect(focused()).toBe('File 0');
      await userEvent.keyboard(' ');
      await expect.poll(preview).toBe('Preview of File 0');
      await expect.element(page.getByRole('dialog', { name: 'File 0' })).toBeVisible();
      await expect.poll(() => document.activeElement).toBe(slot('quick-look'));
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}');
      await expect.poll(preview).toBe('Preview of File 1');
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(preview).toBe(`Preview of File ${kind === 'CollectionGrid' ? 4 : 2}`);
      if (kind !== 'DataTable') expect(chosen()).toEqual([`File ${kind === 'CollectionGrid' ? 4 : 2}`]);
      await userEvent.keyboard(' ');
      await expect.poll(isOpen).toBe(false);
      await expect.poll(focused).toBe(`File ${kind === 'CollectionGrid' ? 4 : 2}`);
    },
  );

  test('beside the list leaves the focus there, and Escape closes only the preview', async () => {
    const onKeyDown = vi.fn();
    await renderIn(
      design,
      // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- It hears what the preview leaves.
      <div onKeyDown={({ key }) => onKeyDown(key)}>
        <Look mode="peek">{lists.List}</Look>
      </div>,
    );
    await pressTab();
    await userEvent.keyboard(' ');
    await expect.poll(preview).toBe('Preview of File 0');
    expect(focused()).toBe('File 0');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.poll(preview).toBe('Preview of File 2');
    expect(focused()).toBe('File 2');
    expect(chosen()).toEqual(['File 2']);
    onKeyDown.mockClear();
    await userEvent.keyboard('{Escape}');
    await expect.poll(isOpen).toBe(false);
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(focused()).toBe('File 2');
    // From a button in the panel the focus goes back to the list, and not to the start of the page.
    await userEvent.keyboard(' ');
    await userEvent.click(page.getByRole('button', { name: 'Previous' }));
    await expect.poll(preview).toBe('Preview of File 1');
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await expect.poll(isOpen).toBe(false);
    await expect.poll(focused).toBe('File 1');
  });

  test('works without a list, and stops at the ends', async () => {
    const onCurrentChange = vi.fn();
    await renderIn(
      design,
      <Look defaultOpen defaultCurrent="f7" onCurrentChange={onCurrentChange} actions={() => <Button>Print</Button>} />,
    );
    await expect.poll(preview).toBe('Preview of File 7');
    await userEvent.click(page.getByRole('button', { name: 'Next' }));
    await expect.poll(preview).toBe('Preview of File 8');
    const next = page.getByRole('button', { name: 'Next' });
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    expect(document.activeElement).toBe(next.element());
    await userEvent.keyboard('{ArrowRight}{ArrowLeft}');
    await expect.poll(preview).toBe('Preview of File 7');
    expect(onCurrentChange.mock.calls).toEqual([['f8'], ['f7']]);
    await expect.element(page.getByRole('button', { name: 'Print' })).toBeVisible();
  });
});

const [design] = designs as [DesignDefinition];

test('goes the other way from right to left', async () => {
  await renderIn(design, <Look defaultOpen defaultCurrent="f3" />, { direction: 'rtl' });
  await expect.poll(preview).toBe('Preview of File 3');
  await userEvent.keyboard('{ArrowLeft}');
  await expect.poll(preview).toBe('Preview of File 4');
});

test('a late preview never comes over a newer one', async () => {
  const answers = new Map<string, (text: string) => void>();
  const signals = new Map<string, AbortSignal>();
  const loadPreview = vi.fn(
    ({ id }: File, signal: AbortSignal) =>
      new Promise<string>((resolve) => {
        answers.set(id, resolve);
        signals.set(id, signal);
      }),
  );
  const look = (title: string): React.ReactElement => (
    <Look<string>
      defaultOpen
      defaultCurrent="f0"
      // Each render gives other functions, and that starts nothing.
      loadPreview={(...given) => loadPreview(...given)}
      renderPreview={(_, text) => <p>{`${title} ${text}`}</p>}
    />
  );
  const screen = await renderAgainIn(design, look('A'));
  await expect.poll(() => answers.has('f0')).toBe(true);
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(() => answers.has('f1')).toBe(true);
  expect(signals.get('f0')!.aborted).toBe(true);
  answers.get('f1')!('new');
  await expect.poll(preview).toBe('A new');
  answers.get('f0')!('old');
  await settle();
  expect(preview()).toBe('A new');
  await screen.rerender(look('B'));
  await expect.poll(preview).toBe('B new');
  expect(loadPreview).toHaveBeenCalledTimes(2);
  // Who goes on quickly does not ask for what is on the way.
  await userEvent.keyboard('{ArrowRight>}{ArrowRight>}{ArrowRight>}{/ArrowRight}');
  await expect.poll(() => answers.has('f4')).toBe(true);
  expect(answers.has('f2')).toBe(false);
});

test('a preview that failed can come again, and the keys stay in the dialog', async () => {
  const loadPreview = vi
    .fn<() => Promise<string>>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue('here');
  await renderIn(
    design,
    <Look<string>
      defaultOpen
      defaultCurrent="f0"
      loadPreview={loadPreview}
      renderPreview={(_, text) => <p>{text}</p>}
    />,
  );
  await userEvent.click(page.getByRole('button', { name: 'Try again' }));
  await expect.poll(preview).toBe('here');
  expect(document.activeElement).toBe(slot('quick-look'));
});

test('a field in the preview keeps its keys', async () => {
  await renderIn(
    design,
    <Look defaultOpen defaultCurrent="f1" renderPreview={({ name }) => <TextField aria-label={name} />} />,
  );
  await userEvent.click(page.getByRole('textbox', { name: 'File 1' }));
  await userEvent.keyboard('a b{ArrowLeft}c');
  await expect.element(page.getByRole('textbox', { name: 'File 1' })).toHaveValue('a cb');
});

test('shows what the app opened, and another one when that is gone', async () => {
  const onOpenChange = vi.fn();
  const look = (items: File[], open = true): React.ReactElement => (
    <Look items={items} open={open} defaultCurrent="f4" onOpenChange={onOpenChange}>
      <List label="Files" items={items} getKey={getKey} renderItem={renderItem} selectionMode="single" />
    </Look>
  );
  // They still have to come.
  const screen = await renderAgainIn(design, look([]));
  expect(isOpen()).toBe(false);
  expect(onOpenChange).not.toHaveBeenCalled();
  await screen.rerender(look(files));
  await expect.poll(preview).toBe('Preview of File 4');
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(preview).toBe('Preview of File 5');
  await screen.rerender(look(files.filter(({ id }) => id !== 'f5')));
  await expect.poll(preview).toBe('Preview of File 6');
  await screen.rerender(look([]));
  await expect.poll(() => onOpenChange.mock.calls).toEqual([[false]]);
});

test('the space bar on the name of a group and in a box does what it did', async () => {
  await renderIn(
    design,
    <Look>
      <List
        label="Files"
        items={files}
        getKey={getKey}
        renderItem={renderItem}
        selectionMode="multiple"
        boxes
        groups={{ of: ({ id }) => (id < 'f4' ? 'Old' : 'New'), collapsible: true }}
      />
    </Look>,
  );
  await pressTab();
  await userEvent.keyboard(' ');
  expect(slots('list-item')).toHaveLength(5);
  await userEvent.keyboard(' ');
  expect(slots('list-item')).toHaveLength(9);
  await userEvent.click(page.getByRole('checkbox', { name: 'Select File 0' }));
  await userEvent.keyboard(' ');
  await settle();
  expect(chosen()).toEqual([]);
  expect(isOpen()).toBe(false);
});

const choosing = {
  ...lists,
  'DataTable with boxes': (
    <DataTable
      label="Files"
      rows={files}
      getRowId={getKey}
      columns={[{ id: 'name', header: 'Name', cell: getName }]}
      selectable
      onRowPress={vi.fn()}
    />
  ),
};
test.each(Object.entries(choosing).filter(([kind]) => kind !== 'DataTable'))(
  'Ctrl with the space bar or a press chooses in a %s, and opens nothing',
  async (_, list) => {
    await renderIn(design, <Look>{list}</Look>);
    document.querySelector<HTMLElement>('[aria-selected]')!.focus();
    await userEvent.keyboard('{Control>} {/Control}');
    await settle();
    expect(isOpen()).toBe(false);
    expect(chosen()).toEqual([expect.stringContaining('File 0')]);
    await userEvent.keyboard('{Control>} {/Control}');
    expect(chosen()).toEqual([]);
    await userEvent.click(page.getByText('File 1'), { modifiers: ['ControlOrMeta'] });
    await userEvent.click(page.getByText('File 3'), { modifiers: ['ControlOrMeta'] });
    expect(chosen()).toEqual([expect.stringContaining('File 1'), expect.stringContaining('File 3')]);
    await settle();
    expect(isOpen()).toBe(false);
  },
);

test('the space bar chooses in the cell of the box of a table, and opens from the row', async () => {
  await renderIn(design, <Look>{choosing['DataTable with boxes']}</Look>);
  document.querySelector<HTMLElement>('[aria-selected]')!.focus();
  await userEvent.keyboard('{ArrowRight} ');
  await settle();
  expect(isOpen()).toBe(false);
  expect(chosen()).toEqual(['File 0']);
  await userEvent.keyboard('{ArrowDown}{Shift>} {/Shift}');
  expect(chosen()).toEqual(['File 0', 'File 1']);
  await userEvent.keyboard('{ArrowLeft} ');
  await expect.poll(preview).toBe('Preview of File 1');
  expect(chosen()).toEqual(['File 0', 'File 1']);
});

test('is a dialog on a phone, where a panel has no room beside the list', async () => {
  await page.viewport(390, 700);
  await renderIn(
    design,
    <Look mode="peek" defaultOpen defaultCurrent="f1">
      {lists.List}
    </Look>,
  );
  await expect.poll(preview).toBe('Preview of File 1');
  expect(document.querySelector('[data-slot="floating-panel"]')).toBeNull();
  expect(slot('quick-look').scrollWidth).toBeLessThanOrEqual(390);
  await page.viewport(900, 680);
});

const isOff = ({ id }: File): boolean => id === 'f0' || id === 'f2';
const withDisabled = {
  CollectionGrid: React.cloneElement(lists.CollectionGrid, { isDisabled: isOff }),
  List: React.cloneElement(lists.List, { isDisabled: isOff }),
  Tree: React.cloneElement(lists.Tree, { isDisabled: isOff }),
};
test.each(Object.entries(withDisabled))('does not open what a %s says is off', async (kind, list) => {
  await renderIn(design, <Look>{list}</Look>);
  await pressTab();
  expect(focused()).toBe('File 0');
  await userEvent.keyboard(' ');
  await settle();
  expect(isOpen()).toBe(false);
  await userEvent.keyboard(kind === 'CollectionGrid' ? '{ArrowRight} ' : '{ArrowDown} ');
  await expect.poll(preview).toBe('Preview of File 1');
  await expect.element(page.getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(preview).toBe('Preview of File 3');
});

test('asks once for a move, and the choice waits until the preview has moved', async () => {
  const onCurrentChange = vi.fn();
  const onSelectionChange = vi.fn<(selection: IdSet) => void>();
  const look = (current: string): React.ReactElement => (
    <Look open current={current} onCurrentChange={onCurrentChange}>
      <List
        label="Files"
        items={files}
        // Another function each time, as in most apps.
        getKey={({ id }) => id}
        renderItem={renderItem}
        selectionMode="multiple"
        defaultSelection={only('f0')}
        onSelectionChange={onSelectionChange}
      />
    </Look>
  );
  const screen = await renderAgainIn(design, look('f0'));
  await expect.poll(preview).toBe('Preview of File 0');
  await userEvent.keyboard('{ArrowRight}');
  await settle();
  expect(onCurrentChange.mock.calls).toEqual([['f1']]);
  expect(onSelectionChange).not.toHaveBeenCalled();
  expect(preview()).toBe('Preview of File 0');
  await screen.rerender(look('f1'));
  await expect.poll(() => onSelectionChange.mock.calls).toEqual([[only('f1')]]);
  expect(onCurrentChange).toHaveBeenCalledTimes(1);
});

test('asks once from the list too, when the app stays at what it shows', async () => {
  const onCurrentChange = vi.fn();
  function App(): React.ReactElement {
    const [, count] = React.useReducer((sum: number) => sum + 1, 0);
    return (
      <Look
        mode="peek"
        open
        current="f0"
        onCurrentChange={(key) => {
          onCurrentChange(key);
          count();
        }}
      >
        <List label="Files" items={files} getKey={({ id }) => id} renderItem={renderItem} selectionMode="single" />
      </Look>
    );
  }
  await renderIn(design, <App />);
  await userEvent.click(page.getByRole('row', { name: 'File 3' }));
  await settle();
  expect(onCurrentChange.mock.calls).toEqual([['f3']]);
});

const withBoxes = {
  CollectionGrid: React.cloneElement(lists.CollectionGrid, { boxes: true, defaultSelection: only('f4') }),
  List: React.cloneElement(lists.List, { boxes: true, defaultSelection: only('f4') }),
  DataTable: React.cloneElement(lists.DataTable, { selectable: true, defaultSelection: only('f4') }),
};
test.each(Object.entries(withBoxes))('leaves what people collected in the boxes of a %s alone', async (_, list) => {
  await renderIn(design, <Look>{list}</Look>);
  const row = [...document.querySelectorAll<HTMLElement>('[aria-rowindex]')].find((one) =>
    one.textContent.includes('File 0'),
  )!;
  row.focus();
  await userEvent.keyboard(' ');
  await expect.poll(preview).toBe('Preview of File 0');
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(preview).toBe('Preview of File 1');
  await settle();
  const ids = [...document.querySelectorAll('[aria-selected="true"]')].map((one) => one.textContent);
  expect(ids).toHaveLength(1);
  expect(ids[0]).toContain('File 4');
});

test('the focus goes to the empty list when the last file goes away', async () => {
  const app = (items: File[]): React.ReactElement => (
    <Dialog title="Outer" defaultOpen>
      <Look items={items}>{React.cloneElement(lists.CollectionGrid, { items })}</Look>
    </Dialog>
  );
  const screen = await renderAgainIn(design, app(files));
  await expect.element(page.getByRole('dialog', { name: 'Outer' })).toBeVisible();
  slots('collection-grid-item')[0]!.focus();
  await userEvent.keyboard(' ');
  await expect.poll(preview).toBe('Preview of File 0');
  await screen.rerender(app([]));
  await expect.poll(isOpen).toBe(false);
  await expect.poll(() => document.activeElement).toBe(slot('collection-grid'));
});

test('another version of the same file is loaded again, and the old one is not shown', async () => {
  const requests: { version: number; signal: AbortSignal; answer: (text: string) => void }[] = [];
  const look = (version: number): React.ReactElement => (
    <Look<string>
      items={[Object.assign({ version }, files[0]!)]}
      getVersion={(file) => (file as File & { version: number }).version}
      defaultOpen
      defaultCurrent="f0"
      loadPreview={(file, signal) =>
        new Promise((answer) => {
          requests.push({ version: (file as File & { version: number }).version, signal, answer });
        })
      }
      renderPreview={(_, text) => <p>{text}</p>}
    />
  );
  const screen = await renderAgainIn(design, look(1));
  await expect.poll(() => requests.length).toBe(1);
  // Another object and other functions are no other version.
  await screen.rerender(look(1));
  await settle(200);
  expect(requests).toHaveLength(1);
  await screen.rerender(look(2));
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[0]!.signal.aborted).toBe(true);
  requests[1]!.answer('second');
  await expect.poll(preview).toBe('second');
  requests[0]!.answer('first');
  await screen.rerender(look(3));
  await expect.poll(() => requests.length).toBe(3);
  expect(requests.map(({ version }) => version)).toEqual([1, 2, 3]);
  expect(preview()).toBeUndefined();
});

test('waits for a key that was never there', async () => {
  const onCurrentChange = vi.fn();
  const look = (items: File[]): React.ReactElement => (
    <Look items={items} open current="f6" onCurrentChange={onCurrentChange}>
      {React.cloneElement(lists.List, { items })}
    </Look>
  );
  const screen = await renderAgainIn(design, look(files.slice(0, 3)));
  await settle();
  expect(onCurrentChange).not.toHaveBeenCalled();
  expect(isOpen()).toBe(false);
  await screen.rerender(look(files));
  await expect.poll(preview).toBe('Preview of File 6');
  await screen.rerender(look(files.slice(0, 6)));
  await settle();
  expect(onCurrentChange.mock.calls).toEqual([['f5']]);
});

test('Down goes on in the same column over what has no preview', async () => {
  await renderIn(
    design,
    <Look items={files.filter(({ id }) => ['f1', 'f5', 'f7'].includes(id))}>{lists.CollectionGrid}</Look>,
  );
  slots('collection-grid-item')[1]!.focus();
  await userEvent.keyboard(' ');
  await expect.poll(preview).toBe('Preview of File 1');
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(preview).toBe('Preview of File 7');
  await userEvent.keyboard('{ArrowDown}');
  await settle();
  expect(preview()).toBe('Preview of File 7');
});

test('a list of other things keeps its keys, also when a key is the same', async () => {
  const onValueChange = vi.fn();
  const onSelectionChange = vi.fn();
  const folders = [{ id: 'f0', name: 'Folder' }];
  await renderIn(
    design,
    <Look>
      <Listbox aria-label="Kind" multiple items={[{ value: 'f0', label: 'Plans' }]} onValueChange={onValueChange} />
      <List
        label="Folders"
        items={folders}
        getKey={getKey}
        renderItem={renderItem}
        selectionMode="multiple"
        onSelectionChange={onSelectionChange}
      />
      {lists.List}
    </Look>,
  );
  await pressTab();
  await userEvent.keyboard(' ');
  expect(onValueChange.mock.calls).toEqual([[['f0']]]);
  await pressTab();
  expect(focused()).toBe('Folder');
  await userEvent.keyboard(' ');
  expect(onSelectionChange).toHaveBeenCalledTimes(1);
  expect(isOpen()).toBe(false);
  await pressTab();
  await userEvent.keyboard(' ');
  await expect.poll(preview).toBe('Preview of File 0');
});

test('a field beside the buttons keeps its keys', async () => {
  await renderIn(
    design,
    <Look defaultOpen defaultCurrent="f1" actions={() => <TextField aria-label="Tags" defaultValue="ab" />} />,
  );
  const field = page.getByRole('textbox', { name: 'Tags' });
  await userEvent.click(field);
  await userEvent.keyboard('{ArrowLeft}x ');
  await expect.element(field).toHaveValue('ax b');
  expect(preview()).toBe('Preview of File 1');
  await userEvent.click(page.getByRole('button', { name: 'Next' }));
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(preview).toBe('Preview of File 3');
});

test.each(Object.entries(lists))('gives the focus to the file in a %s when a link opened it', async (_, list) => {
  // As the page Files does it: closing takes the file out of the address in the same step.
  function FromLink(): React.ReactElement {
    const [current, setCurrent] = React.useState<string | null>('f4');
    return (
      <Look
        current={current}
        open={current !== null}
        onCurrentChange={setCurrent}
        onOpenChange={(open) => !open && setCurrent(null)}
      >
        {list}
      </Look>
    );
  }
  await renderIn(design, <FromLink />);
  await expect.poll(preview).toBe('Preview of File 4');
  await expect.poll(() => document.activeElement).toBe(slot('quick-look'));
  await userEvent.keyboard('{Escape}');
  await expect.poll(isOpen).toBe(false);
  await expect.poll(focused).toBe('File 4');
  await userEvent.keyboard('{Home}');
  expect(focused()).toBe('File 0');
});

test('gives the focus to the list when the file of a link is not in it', async () => {
  const shown = files.slice(5);
  await renderIn(
    design,
    <Look defaultOpen defaultCurrent="f2">
      <List label="Files" items={shown} getKey={getKey} renderItem={renderItem} />
    </Look>,
  );
  await expect.poll(preview).toBe('Preview of File 2');
  await expect.poll(() => document.activeElement).toBe(slot('quick-look'));
  await userEvent.keyboard('{Escape}');
  await expect.poll(focused).toBe('File 5');
});

test('a button opens it where people are in the list, and their choice stays', async () => {
  function App(): React.ReactElement {
    const [open, setOpen] = React.useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Look</Button>
        <Look open={open} onOpenChange={setOpen}>
          {lists.List}
        </Look>
      </>
    );
  }
  await renderIn(design, <App />);
  const file = (name: string): HTMLElement => page.getByRole('row', { name }).element() as HTMLElement;
  await userEvent.click(file('File 1'));
  await userEvent.keyboard(' ');
  await expect.poll(preview).toBe('Preview of File 1');
  await userEvent.keyboard(' ');
  await expect.poll(isOpen).toBe(false);
  await userEvent.click(file('File 2'));
  await userEvent.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
  await userEvent.click(page.getByRole('button', { name: 'Look' }));
  await expect.poll(preview).toBe('Preview of File 4');
  await settle();
  expect(chosen()).toEqual(['File 2', 'File 3', 'File 4']);
  await userEvent.keyboard('{Escape}');
  await expect.poll(focused).toBe('Look');
});

test('the choice goes along to the one after a file that goes away', async () => {
  const look = (items: File[]): React.ReactElement => (
    <Look items={items}>{React.cloneElement(lists.List, { items })}</Look>
  );
  const screen = await renderAgainIn(design, look(files));
  await userEvent.click(page.getByRole('row', { name: 'File 5' }));
  await userEvent.keyboard(' ');
  await expect.poll(preview).toBe('Preview of File 5');
  await screen.rerender(look(files.filter(({ id }) => id !== 'f5')));
  await expect.poll(preview).toBe('Preview of File 6');
  await expect.poll(chosen).toEqual(['File 6']);
});

test('a panel says the name when people go on with its own buttons', async () => {
  await renderIn(design, <Look mode="peek">{lists.List}</Look>);
  const said = (): string | null => slot('quick-look').querySelector(':scope > output')!.textContent;
  await pressTab();
  await userEvent.keyboard(' ');
  await expect.poll(preview).toBe('Preview of File 0');
  expect(said()).toBe('');
  await userEvent.click(page.getByRole('button', { name: 'Next' }));
  await expect.poll(said).toBe('File 1');
  await userEvent.click(page.getByRole('row', { name: 'File 4' }));
  await expect.poll(preview).toBe('Preview of File 4');
  expect(said()).toBe('');
});
