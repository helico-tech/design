import { Button, Combobox, Dialog, Field, Form, Stack } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settle, slot, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
  { value: 'krakvik', label: 'Kråkvik' },
];
const labels = (): (string | null)[] => slots('option-label').map((label) => label.textContent);
const values = (name: string): FormDataEntryValue[] => new FormData(document.querySelector('form')!).getAll(name);
const field = (): HTMLInputElement => slot('combobox-input') as HTMLInputElement;
/** The option that a screen reader says, and that Enter takes. */
const marked = (): string | undefined =>
  document.getElementById(field().getAttribute('aria-activedescendant') ?? '')?.textContent ?? undefined;
const chips = (): (string | null)[] => slots('combobox-chip-label').map((chip) => chip.textContent);
const german = [
  { value: 'schifffahrt', label: 'Donaudampfschifffahrtsgesellschaft am Nordkai' },
  {
    value: 'versicherung',
    label: 'Rechtsschutzversicherungsgesellschaften',
    description: 'Nur mit einer Betriebsgenehmigung der Hafenverwaltung',
  },
];
const isInside = (part: Element, around: Element): boolean => {
  const [a, b] = [part.getBoundingClientRect(), around.getBoundingClientRect()];
  return a.left >= b.left - 1 && a.right <= b.right + 1;
};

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

  test('chooses with a press, and marks what is chosen', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Combobox aria-label="Port" items={ports} defaultValue="veldhaven" onValueChange={onValueChange} />,
    );
    await screen.getByRole('button', { name: 'Show options' }).click();
    await expect.element(page.getByRole('option', { name: 'Veldhaven' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('option', { name: 'Kråkvik' }).click();
    expect(onValueChange.mock.calls).toEqual([['krakvik']]);
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    expect(document.activeElement).toBe(field());
  });

  test('loses nothing with Escape, and closes a dialog around it with the second one', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <Dialog title="Crossing" defaultOpen>
        <Combobox aria-label="Port" items={ports} defaultValue="sundholm" onValueChange={onValueChange} />
        <Combobox
          aria-label="Ports"
          multiple
          items={ports}
          defaultValue={['veldhaven']}
          onValueChange={onValueChange}
        />
      </Dialog>,
    );
    const [one, several] = slots('combobox-input') as HTMLInputElement[];
    one!.focus();
    one!.select();
    await userEvent.keyboard('veld');
    await expect.poll(labels).toEqual(['Veldhaven']);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    await expect.poll(() => one!.value).toBe('Sundholm');
    expect(slots('dialog')).toHaveLength(1);
    several!.focus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('dialog').length).toBe(0);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('puts the old text back when people go on without a choice', async () => {
    await renderIn(
      design,
      <Stack>
        <Combobox aria-label="Port" items={ports} defaultValue="sundholm" />
        <Button>Next</Button>
      </Stack>,
    );
    field().select();
    await userEvent.keyboard('veld');
    await expect.poll(labels).toEqual(['Veldhaven']);
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => field().value).toBe('Sundholm');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
  });

  test('keeps the focus in the field when a button in it goes away', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Combobox aria-label="Port" items={ports} defaultValue="sundholm" onValueChange={onValueChange} />,
    );
    await userEvent.click(slot('combobox-clear'));
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(slots('combobox-clear')).toHaveLength(0);
    expect(document.activeElement).toBe(field());
    await screen.unmount();

    await renderIn(design, <Combobox aria-label="Ports" multiple items={ports} defaultValue={['sundholm']} />);
    await userEvent.click(slot('combobox-chip-remove'));
    expect(chips()).toEqual([]);
    expect(document.activeElement).toBe(field());
  });

  test.each([
    ['ltr', '{ArrowLeft}', '{ArrowRight}'],
    ['rtl', '{ArrowRight}', '{ArrowLeft}'],
  ] as const)('goes through the tags with the arrow keys: %s', async (direction, back, on) => {
    await renderIn(
      design,
      <Combobox aria-label="Ports" multiple items={ports} defaultValue={['veldhaven', 'sundholm', 'krakvik']} />,
      { direction },
    );
    const [first, last] = [slots('combobox-chip')[0]!, slots('combobox-chip')[2]!].map(
      (chip) => chip.getBoundingClientRect().left,
    );
    expect(first! < last!).toBe(direction === 'ltr');
    field().focus();
    await userEvent.keyboard(back + back);
    expect(document.activeElement?.textContent).toBe('Sundholm');
    await userEvent.keyboard('{Delete}');
    expect(chips()).toEqual(['Veldhaven', 'Kråkvik']);
    // The keyboard goes on from there.
    expect(document.activeElement).not.toBe(document.body);
    await userEvent.keyboard(on + on);
    expect(document.activeElement).toBe(field());
  });

  test('takes nothing while it is off or only to read', async () => {
    const onValueChange = vi.fn();
    for (const state of [{ disabled: true }, { readOnly: true }]) {
      // oxlint-disable-next-line no-await-in-loop -- One after the other: there is one page.
      const screen = await renderIn(
        design,
        <Stack>
          <Combobox aria-label="A" items={ports} defaultValue="sundholm" onValueChange={onValueChange} {...state} />
          <Combobox
            aria-label="B"
            multiple
            items={ports}
            defaultValue={['sundholm']}
            onValueChange={onValueChange}
            {...state}
          />
        </Stack>,
      );
      expect([...slots('combobox-clear'), ...slots('combobox-chip-remove')]).toEqual([]);
      for (const input of slots('combobox-input')) {
        input.focus();
        // oxlint-disable-next-line no-await-in-loop -- The same.
        await userEvent.keyboard('{Backspace}{ArrowDown}{ArrowDown}{Enter}{Escape}{Escape}');
      }
      // oxlint-disable-next-line no-await-in-loop -- The same.
      await screen.unmount();
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('shows what the app holds, also when it says no', async () => {
    const onValueChange = vi.fn();
    function Page(): React.ReactElement {
      const [value, setValue] = React.useState<string | null>('sundholm');
      const [several, setSeveral] = React.useState<readonly string[]>(['sundholm']);
      return (
        <>
          <Combobox aria-label="A" items={ports} value={value} onValueChange={onValueChange} />
          <Combobox aria-label="B" multiple items={ports} value={several} onValueChange={onValueChange} />
          <Button
            onClick={() => {
              setValue('krakvik');
              setSeveral(['krakvik', 'veldhaven']);
            }}
          >
            App
          </Button>
        </>
      );
    }
    const screen = await renderIn(design, <Page />);
    const [one] = slots('combobox-input') as HTMLInputElement[];
    await screen.getByRole('button', { name: 'Show options' }).first().click();
    await page.getByRole('option', { name: 'Veldhaven' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith('veldhaven');
    await expect.poll(() => one!.value).toBe('Sundholm');
    await screen.getByRole('button', { name: 'Remove Sundholm' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    expect(chips()).toEqual(['Sundholm']);
    await screen.getByRole('button', { name: 'App' }).click();
    await expect.poll(() => one!.value).toBe('Kråkvik');
    expect(chips()).toEqual(['Kråkvik', 'Veldhaven']);
  });

  test('gives everything that an app sets to the right element', async () => {
    const [ref, onBlur, onKeyDown, onOpenChange] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    await renderIn(
      design,
      <>
        <p id="hint">A hint</p>
        <form id="far" />
        <Combobox
          ref={ref}
          id="port"
          aria-label="Port"
          aria-describedby="hint"
          data-testid="port"
          name="port"
          form="far"
          items={ports}
          defaultValue="sundholm"
          size="lg"
          appearance="chip"
          invalid
          className="mine"
          style={{ marginTop: 7 }}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          onOpenChange={onOpenChange}
        />
      </>,
    );
    expect(ref).toHaveBeenCalledWith(field());
    expect(field().id).toBe('port');
    expect(field().dataset['testid']).toBe('port');
    expect(field().getAttribute('aria-describedby')).toContain('hint');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(new FormData(document.querySelector<HTMLFormElement>('#far')!).get('port')).toBe('sundholm');
    const frame = slot('field-frame');
    expect(frame.dataset).toMatchObject({ size: 'lg', appearance: 'chip', invalid: '' });
    expect(frame.className).toBe('mine');
    expect(frame.style.marginTop).toBe('7px');
    field().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => slot('combobox-popup').dataset['size']).toBe('lg');
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    field().blur();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  test('takes over what its Field says, and an empty one stops the form', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <Form onSubmit={onSubmit}>
        <Field label="Ports" name="ports" required description="Where the ship stops">
          <Combobox multiple items={ports} placeholder="Choose" />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    const input = screen.getByRole('combobox', { name: 'Ports' });
    await expect.element(input).toHaveAttribute('placeholder', 'Choose');
    await expect.element(input).toHaveAttribute('aria-required', 'true');
    expect(slot('field-description').id).toBe(field().getAttribute('aria-describedby'));
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => slots('field-error').length).toBe(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field());
    await userEvent.keyboard('sund');
    await expect.poll(labels).toEqual(['Sundholm']);
    await userEvent.keyboard('{Enter}{Escape}');
    // Beside a tag there is no room for it.
    await expect.element(input).not.toHaveAttribute('placeholder');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
  });

  test('sends one entry for each value', async () => {
    await renderIn(
      design,
      <form>
        <Combobox aria-label="Ports" name="ports" multiple items={ports} defaultValue={['krakvik', 'veldhaven']} />
        <Combobox aria-label="Off" name="off" disabled items={ports} defaultValue="veldhaven" />
      </form>,
    );
    expect(values('ports')).toEqual(['krakvik', 'veldhaven']);
    expect(values('off')).toEqual([]);
  });

  test('says the name of a value that is not among the options', async () => {
    await renderIn(
      design,
      <>
        <Combobox
          aria-label="Ports"
          multiple
          loadItems={() => new Promise<never>(() => undefined)}
          knownOptions={ports}
          defaultValue={['krakvik', 'nobody-knows']}
        />
      </>,
    );
    expect(chips()).toEqual(['Kråkvik', 'nobody-knows']);
  });

  test('shows the groups that have something, and not a disabled option as the first', async () => {
    const onValueChange = vi.fn();
    const groups = [
      { label: 'Ports', options: [...ports, { value: 'sund', label: 'Sund', disabled: true }] },
      { label: 'Ships', options: [{ value: 'ship-1', label: 'Sundvik', description: 'Under repair' }] },
      { label: 'People', options: [{ value: 'ines', label: 'Ines' }] },
    ];
    await renderIn(design, <Combobox aria-label="Look" items={groups} onValueChange={onValueChange} />);
    field().focus();
    await userEvent.keyboard('sund');
    await expect.poll(labels).toEqual(['Sundholm', 'Sund', 'Sundvik']);
    expect(slots('option-group-label').map((label) => label.textContent)).toEqual(['Ports', 'Ships']);
    await expect
      .element(page.getByRole('group', { name: 'Ships' }).getByRole('option', { name: /^Sundvik/ }))
      .toBeVisible();
    await page.getByRole('option', { name: 'Sund', exact: true }).click({ force: true });
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
    // In a description too.
    await userEvent.fill(field(), 'repair');
    await expect.poll(labels).toEqual(['Sundvik']);
  });

  test('opens at the choice, also when it stands behind thousands of others', async () => {
    const ships = Array.from({ length: 5000 }, (_, index) => ({ value: `${index + 1}`, label: `Ship ${index + 1}` }));
    await renderIn(design, <Combobox aria-label="Ship" items={ships} defaultValue="4000" />);
    field().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(marked).toBe('Ship 4000');
    expect(labels().slice(0, 3)).toEqual(['Ship 4000', 'Ship 1', 'Ship 2']);
    await expect.poll(() => slots('option')[0]!.getAttribute('aria-selected')).toBe('true');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(marked).toBe('Ship 1');
    // One near the top keeps its place, because people see it there.
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => labels().slice(0, 2)).toEqual(['Ship 1', 'Ship 2']);
  });

  test('does not choose from the answer to an old question', async () => {
    const [onValueChange, onSubmit] = [vi.fn(), vi.fn((event: React.FormEvent) => event.preventDefault())];
    const answers: ((items: typeof ports) => void)[] = [];
    const signals: { words: string; signal: AbortSignal }[] = [];
    await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <Combobox
          aria-label="Port"
          creatable
          onValueChange={onValueChange}
          loadItems={(words, signal) => {
            signals.push({ words, signal });
            return new Promise((resolve) => {
              answers.push(resolve);
            });
          }}
        />
      </form>,
    );
    field().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => answers.length).toBe(1);
    answers[0]!(ports);
    await expect.poll(labels).toHaveLength(3);
    // Veldhaven is still the first one in the list, and the server has not said whether there is a Sund.
    await userEvent.keyboard('sund{Enter}');
    expect(labels()).toHaveLength(3);
    // On a busy computer the letters come so slowly that it also asks for a part of the word.
    await expect.poll(() => signals.at(-1)?.words).toBe('sund');
    expect(signals.at(-1)?.signal.aborted).toBe(false);
    expect(signals.slice(0, -1).every(({ signal }) => signal.aborted)).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    answers.at(-1)!([ports[1]!]);
    await expect.poll(labels).toEqual(['Sundholm', 'Add “sund”']);
    await expect.poll(marked).toBe('Sundholm');
    await userEvent.keyboard('{Enter}');
    expect(onValueChange.mock.calls).toEqual([['sundholm']]);
  });

  test('says that the server did not answer, and asks again', async () => {
    const loadItems = vi.fn().mockRejectedValueOnce(new Error('Out')).mockResolvedValue(ports);
    await renderIn(design, <Combobox aria-label="Port" loadItems={loadItems} />);
    field().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => slot('option-status').hasAttribute('data-failed')).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(labels).toHaveLength(3);
    expect(slot('option-status').hasAttribute('data-failed')).toBe(false);
  });

  test('keeps long words inside a phone', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 288 }}>
        <Combobox
          aria-label="Gesellschaften"
          multiple
          items={german}
          defaultValue={['schifffahrt', 'versicherung']}
          defaultOpen
        />
      </div>,
    );
    await expect.poll(labels).toHaveLength(2);
    const frame = slot('field-frame');
    for (const chip of slots('combobox-chip')) expect(isInside(chip, frame)).toBe(true);
    for (const button of slots('combobox-chip-remove')) expect(isInside(button, frame)).toBe(true);
    // The first tag does not lie on the second.
    const [first, second] = slots('combobox-chip').map((chip) => chip.getBoundingClientRect());
    expect(first!.bottom).toBeLessThanOrEqual(second!.top + 1);
    const popup = slot('combobox-popup');
    for (const text of [...slots('option-label'), ...slots('option-description')]) {
      expect(isInside(text, popup)).toBe(true);
      expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth + 1);
    }
  });

  test('has other words for nothing found', async () => {
    await renderIn(design, <Combobox aria-label="Port" items={[]} empty="No ports today" defaultOpen />);
    await expect.element(page.getByText('No ports today')).toBeVisible();
  });

  test('says that nothing was found', async () => {
    const screen = await renderIn(design, <Combobox aria-label="Port" items={ports} />);
    await screen.getByRole('combobox', { name: 'Port' }).click();
    await userEvent.keyboard('xyz');
    await expect.element(page.getByText('Nothing found for “xyz”')).toBeVisible();
  });

  test.each([undefined, 'veldhaven'])('keeps what people type when the app draws again: %s', async (value) => {
    let draw = (): void => undefined;
    function App(): React.ReactElement {
      const [count, setCount] = React.useState(0);
      draw = () => setCount(count + 1);
      // New options each time, as an app makes them in passing.
      const items = ports.map((port) => ({ ...port }));
      return <Combobox aria-label={`Port ${count}`} items={items} value={value} defaultValue="sundholm" />;
    }
    await renderIn(design, <App />);
    await userEvent.click(field());
    await userEvent.clear(field());
    await userEvent.keyboard('krak');
    await expect.poll(labels).toEqual(['Kråkvik']);
    draw();
    await expect.poll(() => field().getAttribute('aria-label')).toBe('Port 1');
    await settle();
    expect(field().value).toBe('krak');
    expect(labels()).toEqual(['Kråkvik']);
  });

  test('does not take away what people type a second time', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <Combobox
        aria-label="Ports"
        multiple
        creatable
        items={ports}
        defaultValue={['Tern']}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.click(field());
    await userEvent.keyboard('tern');
    await expect.poll(labels).toEqual(['Tern']);
    const given = page.getByRole('option', { name: 'Tern' });
    await expect.element(given).toHaveAttribute('aria-selected', 'true');
    await expect.element(given).toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(chips()).toEqual(['Tern']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('sends no form while people look for something that is not there', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <Combobox aria-label="Port" name="port" items={ports} defaultValue="sundholm" />
        <Button type="submit">Send</Button>
      </form>,
    );
    await userEvent.click(field());
    await userEvent.clear(field());
    await userEvent.keyboard('zzz');
    await expect.poll(() => slot('option-status').textContent).toContain('zzz');
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(onSubmit).not.toHaveBeenCalled();
    // Closed it is a field as any other.
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
  });

  test('has room for its list below many tags, on a phone too', async () => {
    await page.viewport(390, 740);
    const many = Array.from({ length: 60 }, (_, index) => ({ value: `${index}`, label: `Berth ${index}` }));
    await renderIn(
      design,
      <div style={{ paddingBlockStart: 130 }}>
        <Combobox
          aria-label="Berths"
          multiple
          items={many}
          defaultValue={many.slice(0, 48).map(({ value }) => value)}
        />
      </div>,
    );
    await userEvent.click(field());
    await expect.poll(() => slots('combobox-popup').length).toBe(1);
    await settle();
    const [popup, input] = [slot('combobox-popup'), field()].map((part) => part.getBoundingClientRect());
    expect(popup!.height).toBeGreaterThan(150);
    expect([popup!.top >= 0, popup!.bottom <= 740, popup!.left >= 0, popup!.right <= 390]).toEqual(Array(4).fill(true));
    // And not on the words that people type.
    expect(popup!.top >= input!.bottom - 1 || popup!.bottom <= input!.top + 1).toBe(true);
  });

  test('tells the app only what is new', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <Combobox aria-label="Port" items={ports} defaultValue="sundholm" onValueChange={onValueChange} />
        <Combobox aria-label="Ports" multiple items={ports} defaultValue={['krakvik']} onValueChange={onValueChange} />
        <Button type="reset">Again</Button>
      </form>,
    );
    await screen.getByRole('button', { name: 'Again' }).click();
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Show options' }).first().click();
    await page.getByRole('option', { name: 'Sundholm' }).click();
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('combobox', { name: 'Port', exact: true })).toHaveValue('Sundholm');
  });

  test('a reset also takes away the words that nobody chose', async () => {
    const screen = await renderIn(
      design,
      <form>
        <Combobox aria-label="Ports" multiple items={ports} />
        <Button type="reset">Again</Button>
      </form>,
    );
    await userEvent.click(field());
    await userEvent.keyboard('sund');
    await expect.element(screen.getByRole('combobox')).toHaveValue('sund');
    document.querySelector('form')!.reset();
    await expect.element(screen.getByRole('combobox')).toHaveValue('');
  });

  test('keeps the name of a choice that the server does not give any more', async () => {
    const loadItems = async (query: string): Promise<typeof ports> =>
      ports.filter(({ label }) => label.toLowerCase().startsWith(query));
    await renderIn(design, <Combobox aria-label="Ports" multiple loadItems={loadItems} />);
    await userEvent.click(field());
    await userEvent.keyboard('sund');
    await expect.poll(labels).toEqual(['Sundholm']);
    await page.getByRole('option', { name: 'Sundholm' }).click();
    await expect.poll(chips).toEqual(['Sundholm']);
    await userEvent.keyboard('veld');
    await expect.poll(labels).toEqual(['Veldhaven']);
    expect(chips()).toEqual(['Sundholm']);
  });

  test('asks the server once people stop typing, and not for each letter', async () => {
    const loadItems = vi.fn(async (_query: string) => ports);
    await renderIn(design, <Combobox aria-label="Port" loadItems={loadItems} />);
    await userEvent.click(field());
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => loadItems.mock.calls.length).toBe(1);
    // With a clock of our own, because a busy computer takes longer between two letters than people do.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      for (const letter of 'sund') {
        document.execCommand('insertText', false, letter);
        // oxlint-disable-next-line no-await-in-loop -- One letter after the other.
        await vi.advanceTimersByTimeAsync(150);
      }
      expect(loadItems).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(100);
      expect(loadItems.mock.calls.map(([query]) => query)).toEqual(['', 'sund']);
    } finally {
      vi.useRealTimers();
    }
  });

  test.each(['md', 'lg'] as const)('is one line high with tags that fit beside the empty field: %s', async (size) => {
    const items = [...ports, { value: 'long', label: 'Rechtsschutzversicherungsgesellschaften'.repeat(2) }];
    const box = (value: string[]): React.ReactElement => (
      <div style={{ inlineSize: 300 }}>
        <Combobox aria-label="Ports" multiple size={size} items={items} value={value} />
      </div>
    );
    const screen = await renderIn(design, box(['krakvik']));
    const { height } = slot('field-frame').getBoundingClientRect();
    await screen.unmount();
    await renderIn(design, box(['long']));
    expect(slot('field-frame').getBoundingClientRect().height).toBe(height);
    expect(isInside(slot('combobox-chip'), slot('field-frame'))).toBe(true);
  });

  test('leaves the keys of an input method alone', async () => {
    const two = [
      { value: 'a', label: 'One' },
      { value: 'b', label: 'Two' },
    ];
    await renderIn(design, <Combobox aria-label="Ships" multiple items={two} defaultValue={['a', 'b']} />);
    const input = slot('combobox-input');
    input.focus();
    input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, isComposing: true, keyCode: 229 }),
    );
    await settle();
    expect(slots('combobox-chip')).toHaveLength(2);
  });
});
