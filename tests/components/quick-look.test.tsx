import { Button, type DesignDefinition, QuickLook, type QuickLookProps, TextField } from '@helico-tech/ui';
import { CollectionGrid, List } from '@helico-tech/ui/list';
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
