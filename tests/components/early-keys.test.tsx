import { Button, Combobox, Menu, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSub, Select } from '@helico-tech/ui';
import { TimeField } from '@helico-tech/ui/date';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { pressAndType } from '../support/fast-keys';
import { renderIn, settle, slot } from '../support/render';

const ports = ['Norvik', 'Skarholm', 'Tarnby', 'Veldhaven'].map((label) => ({ value: label, label }));

describe.each(designs)('Keys right after something opens in $id', (design) => {
  test('go to the list of a menu, after the mouse and after the keyboard', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>Port</Button>}>
        <MenuRadioGroup aria-label="Port" value="Norvik" onValueChange={onValueChange}>
          {ports.map(({ value }) => (
            <MenuRadioItem key={value} value={value}>
              {value}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </Menu>,
    );
    const button = screen.getByRole('button', { name: 'Port' });
    await pressAndType(button.element(), 'Home', 'ArrowDown', 'Enter');
    await expect.poll(() => onValueChange.mock.calls).toEqual([['Skarholm']]);
    await expect.element(button).toHaveFocus();
    await expect.poll(() => document.querySelectorAll('[data-slot="menu"][data-open]').length).toBe(0);
    await settle();
    await pressAndType(null, 'Enter', 'End', 'Enter');
    await expect.poll(() => onValueChange.mock.lastCall).toEqual(['Veldhaven']);
  });

  test('a letter goes to the list, and Escape closes it', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>More</Button>}>
        <MenuItem>Copy</MenuItem>
        <MenuItem onClick={onClick}>Rename</MenuItem>
      </Menu>,
    );
    const button = screen.getByRole('button', { name: 'More' });
    await pressAndType(button.element(), 'r', 'Enter');
    await expect.poll(() => onClick.mock.calls.length).toBe(1);
    await expect.element(button).toHaveFocus();
    await settle();
    await pressAndType(button.element(), 'Escape');
    await settle();
    await expect.poll(() => document.querySelectorAll('[data-slot="menu"][data-open]').length).toBe(0);
    await expect.element(button).toHaveFocus();
  });

  test('go to the menu beside an item', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <Menu trigger={<Button>More</Button>}>
        <MenuSub label="Send to">
          <MenuItem>Norvik</MenuItem>
          <MenuItem onClick={onClick}>Tarnby</MenuItem>
        </MenuSub>
        <MenuItem>Rename</MenuItem>
      </Menu>,
    );
    await pressAndType(
      screen.getByRole('button', { name: 'More' }).element(),
      'Home',
      'ArrowRight',
      'ArrowDown',
      'Enter',
    );
    await expect.poll(() => onClick.mock.calls.length).toBe(1);
  });

  test('go to the list of a select and of a combobox', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Select aria-label="Port" items={ports} onValueChange={onValueChange} />
        <Combobox aria-label="Berth" items={ports} onValueChange={onValueChange} />
      </>,
    );
    await pressAndType(screen.getByRole('combobox', { name: 'Port' }).element(), 'Home', 'ArrowDown', 'Enter');
    await expect.poll(() => onValueChange.mock.calls).toEqual([['Skarholm']]);
    await settle();
    await pressAndType(screen.getByRole('combobox', { name: 'Berth' }).element(), 'ArrowDown', 'ArrowDown', 'Enter');
    await expect.poll(() => onValueChange.mock.lastCall).toEqual(['Skarholm']);
  });

  test('go to the times of a field', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <TimeField
        aria-label="Starts"
        options
        min="09:00"
        max="17:30"
        now="2026-03-29T09:41"
        defaultValue="10:00"
        onValueChange={onValueChange}
      />,
      { locale: 'en-GB' },
    );
    await pressAndType(slot('icon-button'), 'Home', 'ArrowDown', 'Enter');
    await expect.poll(() => onValueChange.mock.calls).toEqual([['09:30']]);
  });
});
