import { Button, Dialog, Field, Form } from '@helico-tech/ui';
import { Listbox } from '@helico-tech/ui/list';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

const ships = [
  { value: 'a', label: 'Aurora' },
  { value: 'b', label: 'Borealis', description: 'Tug' },
  { value: 'c', label: 'Corona', disabled: true },
  { value: 'd', label: 'Daybreak' },
  { value: 'e', label: 'Eclipse' },
];
const many = Array.from({ length: 3000 }, (_, index) => ({ value: `v${index}`, label: `Ship ${index}` }));
const option = (label: string): HTMLElement =>
  slots('option').find((one) => one.querySelector('[data-slot="option-label"]')!.textContent === label)!;
const chosen = (): (string | null)[] =>
  slots('option')
    .filter((one) => one.getAttribute('aria-selected') === 'true')
    .map((one) => one.querySelector('[data-slot="option-label"]')!.textContent);
const focused = (): string | null | undefined =>
  document.activeElement?.querySelector('[data-slot="option-label"]')?.textContent;
const isInView = (element: Element): boolean => {
  const box = slot('option-list').getBoundingClientRect();
  const own = element.getBoundingClientRect();
  return own.top >= box.top - 1 && own.bottom <= box.bottom + 1;
};

describe.each(designs)('Listbox in $id', (design) => {
  test('is one stop of Tab, and the keys choose as they go', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <>
        <Listbox aria-label="Ship" items={ships} defaultValue="b" onValueChange={onValueChange} />
        <Button>Next</Button>
      </>,
    );
    await pressTab();
    expect(focused()).toBe('Borealis');
    expect(slots('option')[1]!.dataset.highlighted).toBe('');
    // Keys can read one that is off, and not choose it.
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused).toBe('Corona');
    expect(chosen()).toEqual(['Borealis']);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(chosen).toEqual(['Daybreak']);
    await userEvent.keyboard('{End}{Home}au');
    await expect.poll(chosen).toEqual(['Aurora']);
    await userEvent.keyboard('{End}ec');
    await expect.poll(focused).toBe('Eclipse');
    await userEvent.keyboard('b');
    await settle();
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(['d', 'e', 'a', 'e']);
    await pressTab();
    expect(document.activeElement?.textContent).toBe('Next');
    expect(document.querySelector('[data-highlighted]')).toBeNull();
  });

  test('chooses with a press, and a press on the chosen one leaves it', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <Listbox aria-label="Ship" items={ships} onValueChange={onValueChange} />);
    await userEvent.click(option('Daybreak'));
    await expect.poll(chosen).toEqual(['Daybreak']);
    await userEvent.click(option('Daybreak'));
    await userEvent.keyboard(' ');
    await userEvent.click(option('Corona'), { force: true });
    await settle();
    expect(onValueChange.mock.calls).toEqual([['d']]);
  });

  test('takes several, each with a press or the space bar, and a row of them with Shift', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <Listbox aria-label="Ships" multiple items={ships} onValueChange={onValueChange} />);
    await expect.element(page.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    await userEvent.click(option('Eclipse'));
    await userEvent.click(option('Aurora'));
    await expect.poll(chosen).toEqual(['Aurora', 'Eclipse']);
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'e']);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused).toBe('Borealis');
    expect(chosen()).toEqual(['Aurora', 'Eclipse']);
    await userEvent.keyboard(' ');
    await expect.poll(chosen).toEqual(['Aurora', 'Borealis', 'Eclipse']);
    await userEvent.click(option('Eclipse'));
    await userEvent.click(option('Aurora'));
    await userEvent.click(option('Borealis'));
    await expect.poll(chosen).toEqual([]);
    await userEvent.click(option('Daybreak'), { modifiers: ['Shift'] });
    await expect.poll(chosen).toEqual(['Borealis', 'Daybreak']);
    await userEvent.keyboard('{Control>}a{/Control}');
    await expect.poll(chosen).toEqual(['Aurora', 'Borealis', 'Daybreak', 'Eclipse']);
  });

  test('with modifier a press chooses only that one, as in a list of files', async () => {
    await renderIn(design, <Listbox aria-label="Ships" multiple="modifier" items={ships} />);
    await userEvent.click(option('Aurora'));
    await userEvent.click(option('Borealis'));
    await expect.poll(chosen).toEqual(['Borealis']);
    await userEvent.click(option('Eclipse'), { modifiers: ['ControlOrMeta'] });
    await expect.poll(chosen).toEqual(['Borealis', 'Eclipse']);
    await userEvent.keyboard('{ArrowUp}');
    await expect.poll(chosen).toEqual(['Daybreak']);
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    await expect.poll(chosen).toEqual(['Daybreak', 'Eclipse']);
    // A finger has no keys beside it.
    option('Aurora').dispatchEvent(
      new PointerEvent('click', { bubbles: true, cancelable: true, pointerType: 'touch' }),
    );
    await expect.poll(chosen).toEqual(['Aurora', 'Daybreak', 'Eclipse']);
  });

  test('gives its values to a form, and a form asks for one', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Ship" name="ship" description="One of them" required>
          <Listbox items={ships} />
        </Field>
        <Field label="More ships" name="more">
          <Listbox multiple items={ships} defaultValue={['e']} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    const ship = screen.getByRole('listbox', { name: 'Ship', exact: true });
    await expect.element(ship).toHaveAccessibleDescription('One of them');
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(focused).toBe('Aurora');
    await expect.element(ship).toBeInvalid();
    await expect.poll(() => slots('field-error').length).toBe(1);
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(ship).not.toBeInvalid();
    const second = slots('listbox')[1]!;
    await userEvent.click(second.querySelector<HTMLElement>('[data-slot="option"]')!);
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
    expect(onFormSubmit.mock.calls[0]![0]).toEqual({ ship: 'b', more: ['a', 'e'] });
    const data = new FormData(document.querySelector('form')!);
    expect([data.getAll('ship'), data.getAll('more')]).toEqual([['b'], ['a', 'e']]);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(chosen).toEqual(['Eclipse']);
  });

  test('searches without losing what is chosen', async () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <Field label="Ships">
          <Listbox multiple searchable items={ships} defaultValue={['a']} name="ships" footer={<Button>Add</Button>} />
        </Field>
      </form>,
    );
    const search = screen.getByRole('searchbox', { name: 'Search' });
    await search.click();
    await userEvent.keyboard('tug');
    await expect.poll(() => slots('option').length).toBe(1);
    await userEvent.keyboard('{Enter}');
    await expect.poll(focused).toBe('Borealis');
    await userEvent.keyboard(' ');
    await expect.poll(chosen).toEqual(['Borealis']);
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(search).toHaveFocus();
    await userEvent.keyboard('x');
    await expect.element(screen.getByText('Nothing found for “tugx”')).toBeVisible();
    await search.clear();
    await expect.poll(chosen).toEqual(['Aurora', 'Borealis']);
    expect(onSubmit).not.toHaveBeenCalled();
    expect([...new FormData(document.querySelector('form')!)]).toEqual([
      ['ships', 'a'],
      ['ships', 'b'],
    ]);
  });

  test('has only what is on the screen of thousands, and starts at the chosen one without moving the page', async () => {
    await renderIn(
      design,
      <>
        <div style={{ height: 1500 }} />
        <Listbox aria-label="Ship" items={many} defaultValue="v2000" />
      </>,
    );
    await expect.poll(() => slots('option').some((one) => one.textContent === 'Ship 2000' && isInView(one))).toBe(true);
    await settle(200);
    expect(isInView(option('Ship 2000'))).toBe(true);
    expect(document.scrollingElement!.scrollTop).toBe(0);
    expect(slots('option').length).toBeLessThan(100);
    expect(option('Ship 2000').getAttribute('aria-posinset')).toBe('2001');
    expect(option('Ship 2000').getAttribute('aria-setsize')).toBe('3000');
    option('Ship 2000').focus();
    await userEvent.keyboard('{End}');
    await expect.poll(focused).toBe('Ship 2999');
    await expect.poll(() => isInView(document.activeElement!)).toBe(true);
    await userEvent.keyboard('{Home}');
    await expect.poll(focused).toBe('Ship 0');
  });

  test('stays where a screen reader scrolls it, and does not go back to the chosen one', async () => {
    await renderIn(design, <Listbox aria-label="Ship" items={many} defaultValue="v2" />);
    await expect.poll(() => slots('option').some((one) => one.textContent === 'Ship 2' && isInView(one))).toBe(true);
    await settle(200);
    slot('option-list').scrollTop = 3000;
    await settle(200);
    expect(slot('option-list').scrollTop).toBeGreaterThan(2500);
  });

  test('says the group of an option', async () => {
    await renderIn(
      design,
      <Listbox
        aria-label="Ship"
        items={[
          { label: 'In port', options: ships.slice(0, 2) },
          { label: 'At sea', options: ships.slice(3) },
        ]}
      />,
    );
    expect(slots('option-group-label').map((label) => label.textContent)).toEqual(['In port', 'At sea']);
    await expect.element(page.getByRole('option', { name: 'Daybreak' })).toHaveAccessibleDescription('At sea');
    expect(slots('listbox-line').map((line) => 'divided' in line.dataset)).toEqual([false, false, true, false]);
  });

  test('follows the app, and cannot be changed while it is read-only or disabled', async () => {
    const onValueChange = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    await renderIn(
      design,
      <>
        <Listbox ref={ref} aria-label="Held" items={ships} value="a" onValueChange={onValueChange} />
        <Listbox
          aria-label="Read"
          readOnly
          items={[
            { value: 'r', label: 'Read one' },
            { value: 's', label: 'Other' },
          ]}
          defaultValue="r"
        />
        <Listbox aria-label="Off" disabled items={[{ value: 'o', label: 'Off one' }]} />
      </>,
    );
    expect(ref.current).toBe(slots('listbox')[0]);
    await userEvent.click(option('Daybreak'));
    await settle();
    expect(onValueChange.mock.calls).toEqual([['d']]);
    await userEvent.click(option('Other'));
    await userEvent.click(option('Off one'), { force: true });
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(chosen()).toEqual(['Aurora', 'Read one']);
    await expect.element(page.getByRole('listbox', { name: 'Off' })).toHaveAttribute('aria-disabled', 'true');
    expect(option('Off one').hasAttribute('tabindex')).toBe(false);
  });

  test('leaves Escape to the window around it, and fits a phone from right to left', async () => {
    await page.viewport(320, 600);
    const onOpenChange = vi.fn();
    await renderIn(
      design,
      <Dialog title="Ships" defaultOpen onOpenChange={onOpenChange}>
        <Listbox aria-label="Ship" searchable items={[{ value: 'x', label: 'A'.repeat(70) }, ...ships]} />
      </Dialog>,
      { direction: 'rtl' },
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    expect(slot('option-list').scrollWidth).toBeLessThanOrEqual(slot('option-list').clientWidth);
    option('Aurora').focus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  });

  test('goes back to no choice with the form, when the app holds the value and says so', async () => {
    const onValueChange = vi.fn();
    function Controlled(): React.ReactElement {
      const [value, setValue] = React.useState<string | null>(null);
      return (
        <form>
          <Listbox
            aria-label="Ship"
            items={ships}
            value={value}
            defaultValue={null}
            onValueChange={(next) => {
              onValueChange(next);
              setValue(next);
            }}
          />
          <Button type="reset">Again</Button>
        </form>
      );
    }
    const screen = await renderIn(design, <Controlled />);
    await userEvent.click(option('Aurora'));
    await expect.poll(chosen).toEqual(['Aurora']);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(chosen).toEqual([]);
    expect(onValueChange.mock.calls).toEqual([['a'], [null]]);
  });

  test('keeps the keys when its options go away and come back', async () => {
    let fill: (items: typeof ships) => void = () => undefined;
    function Late(): React.ReactElement {
      const [items, setItems] = React.useState(ships);
      fill = setItems;
      return (
        <>
          <Listbox aria-label="Ship" items={items} />
          <Button>Next</Button>
        </>
      );
    }
    await renderIn(design, <Late />);
    await pressTab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused).toBe('Borealis');
    fill([]);
    // The list itself has the focus now, or nothing has it in a design that does not show an empty one.
    await expect.poll(() => slots('option').length).toBe(0);
    fill(ships);
    await expect.poll(focused).toBe('Borealis');
    await userEvent.keyboard('{ArrowUp}');
    await expect.poll(focused).toBe('Aurora');
    // Who went on meanwhile stays there.
    fill([]);
    await expect.poll(() => slots('option').length).toBe(0);
    const next = page.getByRole('button', { name: 'Next' });
    next.element().focus();
    fill(ships);
    await expect.poll(() => slots('option').length).toBe(5);
    await settle();
    await expect.element(next).toHaveFocus();
  });
});
