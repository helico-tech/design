import { Button, type CommandEntry, CommandPalette, Dialog, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { holdFrames, renderIn, settle, slot, slots } from '../support/render';

const field = (): HTMLInputElement => slot('command-palette-input') as HTMLInputElement;
const marked = (): string | null | undefined =>
  document
    .getElementById(field().getAttribute('aria-activedescendant') ?? '')
    ?.querySelector('[data-slot="option-label"]')?.textContent;
/** Nobody types before that, but a test does. */
const ready = (): Promise<void> => expect.poll(() => document.activeElement === field()).toBe(true);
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

  test('has all that people type right after its keys, before the browser has drawn a frame', async () => {
    const [onNew, onOther] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <>
        <TextField aria-label="New task" />
        <CommandPalette
          commands={[
            { id: 'today', label: 'Today', onSelect: onOther },
            { id: 'settings', label: 'New window', onSelect: onOther },
            { id: 'new', label: 'New list', onSelect: onNew },
          ]}
        />
      </>,
      { platform: 'other' },
    );
    const task = screen.getByRole('textbox', { name: 'New task' });
    await task.click();
    const release = holdFrames();
    try {
      await userEvent.keyboard('{Control>}k{/Control}new list{Enter}');
      expect(onNew).toHaveBeenCalledTimes(1);
    } finally {
      release();
    }
    expect(onOther).not.toHaveBeenCalled();
    await expect.element(task).toHaveValue('');
    await expect.element(task).toHaveFocus();
  });

  test('opens from a button and with other keys, closes with them, and gives the focus back', async () => {
    const onOpenChange = vi.fn();
    function App(): React.ReactElement {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <Button onClick={() => setOpen(true)}>Search</Button>
          <CommandPalette
            commands={[{ id: 'ships', label: 'Ships' }]}
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
            hotkey="Mod+Shift+P"
            placeholder="What now?"
            footer="Enter runs it"
          />
        </>
      );
    }
    const screen = await renderIn(design, <App />, { platform: 'apple' });
    const button = screen.getByRole('button', { name: 'Search' });
    await button.click();
    await expect.poll(() => document.activeElement).toBe(field());
    expect(field().placeholder).toBe('What now?');
    await expect.element(page.getByText('Enter runs it')).toBeVisible();
    // Nobody hears the page behind it, and Tab does not go there.
    await userEvent.keyboard('{Tab}{Tab}{Tab}');
    expect(slot('command-palette').contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('command-palette').length).toBe(0);
    await expect.element(button).toHaveFocus();
    // The keys of another computer, and those of the default, do nothing.
    await userEvent.keyboard('{Control>}{Shift>}p{/Shift}{/Control}{Meta>}k{/Meta}');
    await settle();
    expect(slots('command-palette')).toHaveLength(0);
    onOpenChange.mockClear();
    await userEvent.keyboard('{Meta>}{Shift>}p{/Shift}{/Meta}');
    await expect.poll(() => slots('command-palette').length).toBe(1);
    await userEvent.keyboard('{Meta>}{Shift>}p{/Shift}{/Meta}');
    await expect.poll(() => slots('command-palette').length).toBe(0);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  test('leaves the keys to the app when it wants them', async () => {
    const onKeyDown = vi.fn();
    await renderIn(
      design,
      <>
        <TextField
          aria-label="Name"
          onKeyDown={(event) => {
            onKeyDown(event.defaultPrevented);
          }}
        />
        <CommandPalette hotkey={null} commands={[]} />
      </>,
      { platform: 'other' },
    );
    slot('text-field-input').focus();
    await userEvent.keyboard('{Control>}k{/Control}');
    await settle();
    expect(slots('command-palette')).toHaveLength(0);
    expect(onKeyDown).toHaveBeenLastCalledWith(false);
  });

  test('gives the focus to a dialog that a command opens', async () => {
    function App(): React.ReactElement {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <CommandPalette
            defaultOpen
            commands={[{ id: 'rename', label: 'Rename the ship', onSelect: () => setOpen(true) }]}
          />
          <Dialog title="Rename" open={open} onOpenChange={setOpen}>
            <TextField aria-label="New name" />
          </Dialog>
        </>
      );
    }
    const screen = await renderIn(design, <App />);
    await expect.poll(marked).toBe('Rename the ship');
    await screen.getByRole('option', { name: 'Rename the ship' }).click();
    await expect.poll(() => slots('command-palette').length).toBe(0);
    await expect.element(page.getByRole('textbox', { name: 'New name' })).toHaveFocus();
  });

  test('shows what people used last on top, once, until they type', async () => {
    const commands: CommandEntry[] = [
      { id: 'ships', label: 'Ships' },
      { label: 'Crossing', options: [{ id: 'print', label: 'Print the manifest' }] },
      { id: 'ports', label: 'Ports' },
    ];
    await renderIn(
      design,
      <CommandPalette defaultOpen commands={commands} recent={['ports', 'gone', 'print', 'ports']} />,
    );
    await ready();
    expect(labels()).toEqual(['Ports', 'Print the manifest', 'Ships']);
    expect(slots('option-group-label').map((label) => label.textContent)).toEqual(['Recent']);
    await userEvent.keyboard('s');
    await expect.poll(labels).toEqual(['Ships', 'Print the manifest', 'Ports']);
    expect(slots('option-group-label')).toHaveLength(0);
    // The first one is marked again, also when people went down before.
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.poll(marked).toBe('Ports');
    await userEvent.keyboard('h');
    await expect.poll(marked).toBe('Ships');
  });

  test('shows a page as the app has it now, and Escape closes all of it', async () => {
    const commands = (berths: number): CommandEntry[] => [
      {
        id: 'move',
        label: 'Move to',
        commands: Array.from({ length: berths }, (_, index) => ({ id: `${index}`, label: `Berth ${index + 1}` })),
      },
    ];
    let change = (_berths: number): void => undefined;
    function App(): React.ReactElement {
      const [berths, setBerths] = React.useState(1);
      change = setBerths;
      return <CommandPalette defaultOpen commands={commands(berths)} />;
    }
    await renderIn(design, <App />);
    await expect.poll(marked).toBe('Move to');
    await ready();
    await userEvent.keyboard('{Enter}');
    await expect.poll(labels).toEqual(['Berth 1']);
    expect(field().getAttribute('aria-label')).toBe('Move to');
    change(2);
    await expect.poll(labels).toEqual(['Berth 1', 'Berth 2']);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('command-palette').length).toBe(0);
  });

  test('runs nothing from the answer to an old question', async () => {
    const onSelect = vi.fn();
    const answers: ((names: string[]) => void)[] = [];
    const ship = (label: string): CommandEntry => ({ id: label, label, onSelect: () => onSelect(label) });
    const loadCommands = (): Promise<CommandEntry[]> =>
      new Promise((resolve) => {
        answers.push((names) => resolve(names.map(ship)));
      });
    await renderIn(
      design,
      <CommandPalette defaultOpen commands={[{ id: 'sink', label: 'Scrap a ship', loadCommands }]} />,
    );
    await expect.poll(marked).toBe('Scrap a ship');
    await ready();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => answers.length).toBe(1);
    answers[0]!(['Albatros', 'Noordster']);
    await expect.poll(marked).toBe('Albatros');
    await userEvent.keyboard('noord{Enter}');
    await settle();
    expect(onSelect).not.toHaveBeenCalled();
    await expect.poll(() => answers.length).toBe(2);
    answers[1]!(['Noordster']);
    await expect.poll(marked).toBe('Noordster');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => onSelect.mock.calls).toEqual([['Noordster']]);
  });

  test('says that a server did not answer, or that there is nothing', async () => {
    const loadCommands = vi.fn(() => Promise.reject(new Error('Out')));
    await renderIn(
      design,
      <CommandPalette defaultOpen commands={[{ id: 'find', label: 'Find', loadCommands }]} empty="No such command" />,
    );
    await expect.poll(marked).toBe('Find');
    await ready();
    await userEvent.keyboard('xyz');
    await expect.element(page.getByText('No such command')).toBeVisible();
    await userEvent.clear(field());
    await expect.poll(marked).toBe('Find');
    await ready();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slot('option-status').hasAttribute('data-failed')).toBe(true);
  });

  test('its keys stand from left to right, also in a text from right to left', async () => {
    const print = { id: 'print', label: 'Print', keys: 'Mod+P' };
    await renderIn(design, <CommandPalette defaultOpen commands={[print]} />, {
      platform: 'apple',
      direction: 'rtl',
    });
    await expect.poll(() => slots('option-key').length).toBe(2);
    const [first, second] = slots('option-key').map((key) => key.getBoundingClientRect().left);
    expect(first).toBeLessThan(second!);
  });

  test.each(['ltr', 'rtl'] as const)('keeps long words inside a phone: %s', async (direction) => {
    await page.viewport(320, 640);
    await renderIn(
      design,
      <CommandPalette
        defaultOpen
        commands={[
          {
            id: 'move',
            label: 'Verlegung an einen anderen Liegeplatz der Donaudampfschifffahrtsgesellschaft',
            keys: 'Mod+Shift+V',
            description: 'Betriebsgenehmigungsverfahren',
            commands: [{ id: 'one', label: 'Liegeplatz 1' }],
          },
        ]}
      />,
      { direction, platform: 'other' },
    );
    await expect.poll(() => slots('option').length).toBe(1);
    await ready();
    const inside = (part: Element): void => {
      const [a, b] = [part.getBoundingClientRect(), slot('command-palette').getBoundingClientRect()];
      expect(a.left).toBeGreaterThanOrEqual(b.left - 1);
      expect(a.right).toBeLessThanOrEqual(b.right + 1);
    };
    const palette = slot('command-palette').getBoundingClientRect();
    expect(palette.left).toBeGreaterThanOrEqual(0);
    expect(palette.right).toBeLessThanOrEqual(320);
    for (const name of ['option-label', 'option-description', 'command-palette-input']) inside(slot(name));
    for (const end of slots('option-end')) inside(end);
    expect(slot('option-label').scrollWidth).toBeLessThanOrEqual(slot('option-label').clientWidth + 1);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('command-palette-page').length).toBe(1);
    inside(slot('command-palette-page'));
    inside(field());
    // There is still room to type.
    expect(field().getBoundingClientRect().width).toBeGreaterThan(100);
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

  test('keys that people hold down open it once', async () => {
    const onOpenChange = vi.fn();
    await renderIn(design, <CommandPalette commands={[{ id: 'a', label: 'Ships' }]} onOpenChange={onOpenChange} />, {
      platform: 'other',
    });
    const press = (repeat: boolean): boolean =>
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, repeat, bubbles: true, cancelable: true }),
      );
    press(false);
    await expect.poll(() => slots('command-palette').length).toBe(1);
    // Not the bar of the browser either.
    expect(press(true)).toBe(false);
    expect(press(true)).toBe(false);
    await settle();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(slots('command-palette')).toHaveLength(1);
  });

  test('people go on typing after a press on another page, and are asked for the right thing there', async () => {
    const commands: CommandEntry[] = [
      { id: 'move', label: 'Move to', commands: [{ id: 'one', label: 'Berth 1' }] },
      { id: 'find', label: 'Find a ship', commands: [{ id: 'two', label: 'Tern' }] },
    ];
    await renderIn(design, <CommandPalette defaultOpen commands={commands} placeholder="A command" />);
    await ready();
    expect(field().placeholder).toBe('A command');
    await page.getByText('Move to').click();
    await expect.poll(labels).toEqual(['Berth 1']);
    // Not "a command": here are only berths.
    expect(field().placeholder).toBe('Search');
    field().blur();
    await userEvent.click(slot('command-palette-page'));
    await expect.poll(labels).toEqual(['Move to', 'Find a ship']);
    await ready();
    await page.getByText('Find a ship').click();
    await ready();
    await expect.poll(labels).toEqual(['Tern']);
    await userEvent.keyboard('ter');
    await expect.element(page.getByRole('combobox')).toHaveValue('ter');
  });

  test('puts the best first', async () => {
    const commands: CommandEntry[] = [
      { id: 'a', label: 'Print the crew', keywords: ['ship'] },
      { id: 'b', label: 'Find a ship' },
      { id: 'c', label: 'Ship to the yard' },
    ];
    await renderIn(design, <CommandPalette defaultOpen commands={commands} />);
    await ready();
    await userEvent.keyboard('ship');
    await expect.poll(labels).toEqual(['Ship to the yard', 'Find a ship', 'Print the crew']);
  });
});
