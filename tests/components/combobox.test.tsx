import { Button, Combobox, Field } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
  { value: 'krakvik', label: 'Kråkvik' },
];
const labels = (): (string | null)[] => slots('option-label').map((label) => label.textContent);
const values = (name: string): FormDataEntryValue[] => new FormData(document.querySelector('form')!).getAll(name);

describe.each(designs)('Combobox in $id', (design) => {
  test('finds an option by typing, and gives its value to the form', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <Field label="Port">
          <Combobox name="port" items={ports} onValueChange={onValueChange} />
        </Field>
        <Button type="reset">Again</Button>
      </form>,
    );
    const input = screen.getByRole('combobox', { name: 'Port' });
    await input.click();
    await userEvent.keyboard('KRAK');
    await expect.poll(labels).toEqual(['Kråkvik']);
    expect(slot('highlight-mark').textContent).toBe('Kråk');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('krakvik');
    await expect.element(input).toHaveValue('Kråkvik');
    expect(values('port')).toEqual(['krakvik']);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.element(input).toHaveValue('');
    expect(values('port')).toEqual(['']);
  });

  test('shows all options again when it opens with a value', async () => {
    const screen = await renderIn(design, <Combobox aria-label="Port" items={ports} defaultValue="sundholm" />);
    await expect.element(screen.getByRole('combobox', { name: 'Port' })).toHaveValue('Sundholm');
    await screen.getByRole('button', { name: 'Show options' }).click();
    await expect.poll(labels).toEqual(['Veldhaven', 'Sundholm', 'Kråkvik']);
  });

  test('takes several values, also ones of their own', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Combobox
        aria-label="Ports"
        multiple
        creatable
        items={ports}
        defaultValue={['veldhaven']}
        onValueChange={onValueChange}
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Ports' });
    await input.click();
    await userEvent.keyboard('sund');
    await expect.poll(labels).toEqual(['Sundholm', 'Add “sund”']);
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['veldhaven', 'sundholm']);
    // It stays open, and the words are gone.
    await expect.element(input).toHaveValue('');
    expect(slots('combobox-popup')).toHaveLength(1);
    await userEvent.keyboard('Tern');
    await expect.poll(labels).toEqual(['Add “Tern”']);
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith(['veldhaven', 'sundholm', 'Tern']);
    // A screen reader hears only the list while it is open.
    await userEvent.keyboard('{Escape}');
    await page.getByRole('button', { name: 'Remove Veldhaven' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith(['sundholm', 'Tern']);
    await input.click();
    await userEvent.keyboard('{Backspace}');
    expect(onValueChange).toHaveBeenLastCalledWith(['sundholm']);
  });

  test('asks a server, and keeps the old options until the new ones are there', async () => {
    let answer = (_items: typeof ports): void => undefined;
    const loadItems = vi.fn(
      (_query: string, _signal: AbortSignal) =>
        new Promise<typeof ports>((resolve) => {
          answer = resolve;
        }),
    );
    const screen = await renderIn(design, <Combobox aria-label="Port" loadItems={loadItems} />);
    await screen.getByRole('combobox', { name: 'Port' }).click();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => loadItems.mock.calls.length).toBe(1);
    expect(slot('option-status').hasAttribute('data-loading')).toBe(true);
    answer(ports);
    await expect.poll(labels).toEqual(['Veldhaven', 'Sundholm', 'Kråkvik']);
    await userEvent.keyboard('sun');
    await expect.poll(() => loadItems.mock.lastCall![0]).toBe('sun');
    expect(labels()).toHaveLength(3);
    answer([ports[1]!]);
    await expect.poll(labels).toEqual(['Sundholm']);
  });

  test('says that nothing was found', async () => {
    const screen = await renderIn(design, <Combobox aria-label="Port" items={ports} />);
    await screen.getByRole('combobox', { name: 'Port' }).click();
    await userEvent.keyboard('xyz');
    await expect.element(page.getByText('Nothing found for “xyz”')).toBeVisible();
  });
});
