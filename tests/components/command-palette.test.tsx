import { type CommandEntry, CommandPalette } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settle, slot, slots } from '../support/render';

const labels = (): (string | null)[] => slots('option-label').map((label) => label.textContent);

describe.each(designs)('CommandPalette in $id', (design) => {
  test('opens with its keys, finds a command and runs it', async () => {
    const [onPrint, onRun] = [vi.fn(), vi.fn()];
    const commands: CommandEntry[] = [
      { id: 'ships', label: 'Ships', keywords: ['fleet'] },
      { label: 'Crossing', options: [{ id: 'print', label: 'Print the manifest', keys: 'Mod+P', onSelect: onPrint }] },
    ];
    await renderIn(design, <CommandPalette commands={commands} onRun={onRun} />, { platform: 'other' });
    await userEvent.keyboard('{Control>}k{/Control}');
    await expect.element(page.getByRole('dialog', { name: 'Commands' })).toBeVisible();
    await expect.element(page.getByRole('combobox')).toHaveFocus();
    await expect.poll(labels).toEqual(['Ships', 'Print the manifest']);
    await userEvent.keyboard('fleet');
    await expect.poll(labels).toEqual(['Ships']);
    await userEvent.clear(page.getByRole('combobox'));
    await userEvent.keyboard('mani');
    await expect.poll(labels).toEqual(['Print the manifest']);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('command-palette').length).toBe(0);
    expect(onPrint).toHaveBeenCalledTimes(1);
    expect(onRun).toHaveBeenCalledWith(expect.objectContaining({ id: 'print' }));
  });

  test('goes into a list of its own and back', async () => {
    const onSelect = vi.fn();
    const commands: CommandEntry[] = [
      { id: 'move', label: 'Move to', commands: [{ id: 'one', label: 'Berth 1', onSelect }] },
      { id: 'ships', label: 'Ships' },
    ];
    await renderIn(design, <CommandPalette defaultOpen commands={commands} recent={['ships']} />);
    await expect.poll(labels).toEqual(['Ships', 'Move to']);
    await page.getByText('Move to').click();
    await expect.poll(labels).toEqual(['Berth 1']);
    await expect.element(page.getByRole('combobox')).toHaveFocus();
    await userEvent.keyboard('{Backspace}');
    await expect.poll(labels).toEqual(['Ships', 'Move to']);
    await page.getByText('Move to').click();
    await expect.poll(() => slots('command-palette-page').length).toBe(1);
    await userEvent.click(slot('command-palette-page'));
    await expect.poll(labels).toEqual(['Ships', 'Move to']);
    expect(onSelect).not.toHaveBeenCalled();
  });

  test('does not run what is off, and keeps what people know in the list', async () => {
    const onSelect = vi.fn();
    const commands: CommandEntry[] = [{ id: 'cancel', label: 'Cancel the crossing', disabled: true, onSelect }];
    await renderIn(design, <CommandPalette defaultOpen commands={commands} />);
    await expect.poll(labels).toEqual(['Cancel the crossing']);
    slot('option').click();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(onSelect).not.toHaveBeenCalled();
    expect(slots('command-palette')).toHaveLength(1);
  });

  test('asks a server on a page of its own', async () => {
    const onSelect = vi.fn();
    const loadCommands = vi.fn(async (query: string) => [{ id: 'ship', label: `Ship ${query}`, onSelect }]);
    const commands: CommandEntry[] = [
      { id: 'find', label: 'Find a ship', loadCommands },
      { id: 'port', label: 'Find a port', loadCommands: () => new Promise(() => undefined) },
    ];
    await renderIn(design, <CommandPalette defaultOpen commands={commands} />);
    await expect.poll(labels).toEqual(['Find a ship', 'Find a port']);
    await expect.element(page.getByRole('combobox')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(labels).toEqual(['Ship ']);
    // The options of one page never show on another.
    await userEvent.keyboard('{Backspace}');
    await page.getByText('Find a port').click();
    await expect.poll(() => slots('command-palette-page').length).toBe(1);
    expect(labels()).toEqual([]);
    await userEvent.keyboard('{Backspace}');
    await page.getByText('Find a ship').click();
    await expect.poll(labels).toEqual(['Ship ']);
    await userEvent.keyboard('tij');
    await expect.poll(labels).toEqual(['Ship tij']);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => onSelect.mock.calls.length).toBe(1);
  });
});
