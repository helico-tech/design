import { Autocomplete, Button, Dialog, Field, Form, InputGroup, InputGroupText } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
  { value: 'sundby', label: 'Sundby' },
  { value: 'krakvik', label: 'Kråkvik' },
];
const input = (): HTMLInputElement => slot('autocomplete-input') as HTMLInputElement;
const labels = (): (string | null)[] => slots('option-label').map((label) => label.textContent);

describe.each(designs)('Autocomplete in $id', (design) => {
  test('takes any text, and a form gets what people see', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Port" name="port" required>
          <Autocomplete items={ports} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => document.activeElement).toBe(input());
    await expect.element(screen.getByRole('combobox', { name: 'Port' })).toBeInvalid();
    await userEvent.keyboard('sun');
    await expect.poll(labels).toEqual(['Sundholm', 'Sundby']);
    expect(slots('option').some((option) => 'highlighted' in option.dataset)).toBe(false);
    // Nothing is chosen for them: Enter sends the words as they are.
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ port: 'sun' }]]);
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(() => input().value).toBe('');
  });

  test('writes the suggestion that people take, with the keys or a press', async () => {
    const onSelect = vi.fn();
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <Autocomplete aria-label="Port" items={ports} onSelect={onSelect} onValueChange={onValueChange} />,
    );
    await userEvent.click(input());
    await userEvent.keyboard('krak');
    await expect.poll(labels).toEqual(['Kråkvik']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(() => input().value).toBe('Kråkvik');
    expect(onSelect.mock.calls).toEqual([[ports[3]]]);
    expect(onValueChange).toHaveBeenLastCalledWith('Kråkvik');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    await userEvent.fill(input(), 'sund');
    await page.getByRole('option', { name: 'Sundby' }).click();
    await expect.poll(() => input().value).toBe('Sundby');
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(input());
  });

  test('shows no list without a suggestion, and keeps the words with Escape', async () => {
    const onOpenChange = vi.fn();
    await renderIn(
      design,
      <Dialog title="Route" defaultOpen onOpenChange={onOpenChange}>
        <Autocomplete aria-label="Port" items={ports} />
      </Dialog>,
    );
    input().focus();
    await userEvent.keyboard('sundx');
    await settle();
    expect(slots('combobox-popup')).toHaveLength(0);
    expect(input().getAttribute('aria-expanded')).toBe('false');
    await userEvent.keyboard('{Backspace}');
    await expect.poll(labels).toEqual(['Sundholm', 'Sundby']);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    expect(input().value).toBe('sund');
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  });

  test('a late answer never takes the place of a newer one', async () => {
    const answers = new Map<string, (items: typeof ports) => void>();
    const loadItems = vi.fn(
      (query: string, _signal: AbortSignal) =>
        new Promise<typeof ports>((resolve) => {
          answers.set(query, resolve);
        }),
    );
    await renderIn(design, <Autocomplete aria-label="Port" loadItems={loadItems} />);
    await userEvent.click(input());
    await userEvent.keyboard('s');
    await expect.poll(() => answers.has('s')).toBe(true);
    expect(slots('autocomplete-spinner')).toHaveLength(1);
    await userEvent.keyboard('un');
    await expect.poll(() => answers.has('sun')).toBe(true);
    expect(loadItems.mock.calls[0]![1].aborted).toBe(true);
    answers.get('sun')!([ports[1]!]);
    await expect.poll(labels).toEqual(['Sundholm']);
    answers.get('s')!(ports);
    await settle();
    expect(labels()).toEqual(['Sundholm']);
    expect(slots('autocomplete-spinner')).toHaveLength(0);
  });

  test('a server that does not answer stops nobody', async () => {
    await renderIn(design, <Autocomplete aria-label="Port" loadItems={() => Promise.reject(new Error('No answer'))} />);
    await userEvent.click(input());
    await userEvent.keyboard('sun');
    await settle(400);
    expect(slots('combobox-popup')).toHaveLength(0);
    expect(slots('autocomplete-spinner')).toHaveLength(0);
    expect(input().value).toBe('sun');
  });

  test('can write the suggestion of the arrow keys in the field, and then it is the value', async () => {
    const onSelect = vi.fn();
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <Autocomplete
          aria-label="Port"
          name="port"
          mode="both"
          items={ports}
          onSelect={onSelect}
          onValueChange={onValueChange}
        />
        <Button>Next</Button>
      </form>,
    );
    await userEvent.click(input());
    await userEvent.keyboard('sund');
    await expect.poll(labels).toEqual(['Sundholm', 'Sundby']);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => input().value).toBe('Sundholm');
    expect(labels()).toEqual(['Sundholm', 'Sundby']);
    // Escape gives their own words back.
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => input().value).toBe('sund');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(labels).toEqual(['Sundholm', 'Sundby']);
    if (input().value === 'sund') await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => input().value).toBe('Sundholm');
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    const seen = input().value;
    expect(seen).toBe('Sundholm');
    expect(onValueChange).toHaveBeenLastCalledWith(seen);
    expect(onSelect.mock.calls).toEqual([[ports[1]]]);
    expect(new FormData(document.querySelector('form')!).get('port')).toBe(seen);
  });

  test('shows a few of many, or all of them whatever people type', async () => {
    await renderIn(
      design,
      <Autocomplete aria-label="Port" mode="inline" limit={3} items={[{ label: 'Ports', options: ports }]} />,
    );
    await userEvent.click(input());
    await userEvent.keyboard('x');
    await expect.poll(labels).toEqual(['Veldhaven', 'Sundholm', 'Sundby']);
    expect(slot('option-group-label').textContent).toBe('Ports');
  });

  test('follows the value of the app', async () => {
    function Upper(): React.ReactElement {
      const [value, setValue] = React.useState('A');
      return <Autocomplete aria-label="Port" value={value} onValueChange={(next) => setValue(next.toUpperCase())} />;
    }
    await renderIn(design, <Upper />);
    await userEvent.type(input(), 'bc');
    await expect.poll(() => input().value).toBe('ABC');
  });

  test('cannot be changed while it is read-only or disabled, and stands in a group', async () => {
    const ref = React.createRef<HTMLInputElement>();
    const screen = await renderIn(
      design,
      <>
        <Autocomplete aria-label="Off" disabled items={ports} />
        <InputGroup>
          <InputGroupText>from</InputGroupText>
          <Autocomplete ref={ref} aria-label="Read" readOnly items={ports} defaultValue="Sund" />
        </InputGroup>
      </>,
    );
    await expect.element(screen.getByRole('combobox', { name: 'Off' })).toBeDisabled();
    const read = screen.getByRole('combobox', { name: 'Read' });
    await expect.element(read).toHaveAccessibleDescription('from');
    expect(ref.current).toBe(read.element());
    await read.click();
    await userEvent.keyboard('x');
    await expect.element(read).toHaveValue('Sund');
    expect(slots('field-frame')).toHaveLength(2);
  });

  test('hangs its list from the field on a phone, from right to left', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <Autocomplete aria-label="Port" items={ports} />
      </div>,
      { direction: 'rtl' },
    );
    await userEvent.click(input());
    await userEvent.keyboard('s');
    await expect.poll(() => slots('combobox-popup').length).toBe(1);
    await expect
      .poll(() =>
        Math.abs(
          slot('combobox-popup').getBoundingClientRect().right - slot('field-frame').getBoundingClientRect().right,
        ),
      )
      .toBeLessThanOrEqual(8);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });

  test('tells once what people took with the keys, and not again when they go on', async () => {
    const onSelect = vi.fn();
    await renderIn(
      design,
      <>
        <Autocomplete aria-label="Port" mode="both" items={ports} onSelect={onSelect} />
        <Button>Next</Button>
      </>,
    );
    await userEvent.click(input());
    await userEvent.keyboard('sund');
    await expect.poll(labels).toEqual(['Sundholm', 'Sundby']);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => input().value).toBe('Sundholm');
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledOnce();
    await pressTab();
    expect(document.activeElement?.textContent).toBe('Next');
    await settle();
    expect(onSelect.mock.calls).toEqual([[ports[1]]]);
  });

  test.each(['email', 'search', 'tel', 'text', 'url'] as const)('goes to both ends of its %s', async (type) => {
    const errors: string[] = [];
    const listen = (event: ErrorEvent): void => {
      event.preventDefault();
      errors.push(event.message);
    };
    window.addEventListener('error', listen);
    await renderIn(design, <Autocomplete aria-label="Port" type={type} items={ports} defaultValue="kai" />);
    input().focus();
    await userEvent.keyboard('{Home}{End}x');
    await settle();
    window.removeEventListener('error', listen);
    expect(errors).toEqual([]);
    expect(input().value).toContain('x');
  });

  test('asks a loader that comes later at once, and another source again', async () => {
    const answers: { from: string; give: () => void; signal: AbortSignal }[] = [];
    const from =
      (name: string) =>
      (_query: string, signal: AbortSignal): Promise<typeof ports> =>
        new Promise((resolve) => {
          answers.push({ from: name, give: () => resolve([{ value: name, label: name }]), signal });
        });
    let change: (props: { source?: string; name?: string }) => void = () => undefined;
    function Late(): React.ReactElement {
      const [{ source, name }, setProps] = React.useState<{ source?: string; name?: string }>({});
      change = setProps;
      // A new function in each render, as most apps have it.
      return <Autocomplete aria-label="Port" defaultOpen source={source} loadItems={name ? from(name) : undefined} />;
    }
    await renderIn(design, <Late />);
    await settle();
    change({ name: 'one' });
    await expect.poll(() => answers.map((answer) => answer.from)).toEqual(['one']);
    // The same source again is no reason to ask.
    change({ name: 'one' });
    await settle();
    expect(answers).toHaveLength(1);
    change({ name: 'two', source: 'two' });
    await expect.poll(() => answers.map((answer) => answer.from)).toEqual(['one', 'two']);
    expect(answers[0]!.signal.aborted).toBe(true);
    answers[1]!.give();
    await expect.poll(labels).toEqual(['two']);
    answers[0]!.give();
    await settle();
    expect(labels()).toEqual(['two']);
    change({ name: 'three', source: 'three' });
    await expect.poll(labels).toEqual([]);
  });

  test('says that it is open when people see a list', async () => {
    const onOpenChange = vi.fn();
    let answer: (items: typeof ports) => void = () => undefined;
    const loadItems = (): Promise<typeof ports> =>
      new Promise((resolve) => {
        answer = resolve;
      });
    await renderIn(design, <Autocomplete aria-label="Port" loadItems={loadItems} onOpenChange={onOpenChange} />);
    await userEvent.click(input());
    await userEvent.keyboard('s');
    await expect.poll(() => slots('autocomplete-spinner').length).toBe(1);
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
    answer(ports);
    await expect.poll(() => slots('combobox-popup').length).toBe(1);
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});
