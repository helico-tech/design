import { Button, CheckboxGroup, type ChoiceOption, Field, Fieldset, Form } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

const ways = [
  {
    value: 'mail',
    label: 'Mail',
    description: (
      <>
        At once. <a href="#more">More</a>
      </>
    ),
  },
  { value: 'text', label: 'Text message' },
  { value: 'post', label: 'Post', disabled: true },
] as const satisfies readonly ChoiceOption[];

describe.each(designs)('CheckboxGroup in $id', (design) => {
  test('gives its own element to the app', async () => {
    const ref = vi.fn();
    const screen = await renderIn(design, <CheckboxGroup aria-label="Quay" items={ways} ref={ref} />);
    expect(ref.mock.calls).toEqual([[slots('checkbox-group')[0]]]);
    await screen.unmount();
    expect(ref).toHaveBeenLastCalledWith(null);
  });

  test('gives the values in the order of the options, not of the clicks', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <CheckboxGroup aria-label="Ways" items={ways} onValueChange={onValueChange} />,
    );
    await expect.element(screen.getByRole('group', { name: 'Ways' })).toBeInTheDocument();
    await screen.getByText('Text message').click();
    expect(onValueChange).toHaveBeenLastCalledWith(['text']);
    await screen.getByText('Mail', { exact: true }).click();
    expect(onValueChange).toHaveBeenLastCalledWith(['mail', 'text']);
    await screen.getByText('Text message').click();
    expect(onValueChange).toHaveBeenLastCalledWith(['mail']);
    await screen.getByText('Post').click({ force: true });
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  test('has every box in the order of Tab, and Space changes one', async () => {
    const screen = await renderIn(design, <CheckboxGroup aria-label="Ways" items={ways} />);
    await pressTab();
    await expect.element(screen.getByRole('checkbox', { name: 'Mail' })).toHaveFocus();
    // The link in the description of the first one.
    await pressTab();
    await pressTab();
    const text = screen.getByRole('checkbox', { name: 'Text message' });
    await expect.element(text).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect.element(text).toBeChecked();
  });

  test('takes a click anywhere on a card, but not on a link in it', async () => {
    const screen = await renderIn(design, <CheckboxGroup aria-label="Ways" appearance="card" items={ways} />);
    const mail = screen.getByRole('checkbox', { name: 'Mail' });
    const card = slots('checkbox')[0]!.getBoundingClientRect();
    await screen.getByRole('group').click({ position: { x: card.width - 6, y: 6 } });
    await expect.element(mail).toBeChecked();
    await screen.getByRole('link', { name: 'More' }).click();
    await expect.element(mail).toBeChecked();
  });

  test('that is required stops the form until one box is on', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Ways" name="ways" required>
          <CheckboxGroup items={ways} />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    await expect.element(screen.getByRole('group', { name: 'Ways' })).toBeInTheDocument();
    const send = screen.getByRole('button', { name: 'Send' });
    await send.click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('checkbox', { name: 'Mail' })).toHaveFocus();
    expect(slots('field-error-text')).toHaveLength(1);
    await screen.getByRole('checkbox', { name: 'Text message' }).click();
    await send.click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ ways: ['text'] }]]);
  });

  test('goes back to its first values on reset', async () => {
    const screen = await renderIn(
      design,
      <Form>
        <CheckboxGroup aria-label="Ways" items={ways} defaultValue={['mail']} selectAll />
        <Button type="reset">Undo</Button>
      </Form>,
    );
    await screen.getByText('Mail', { exact: true }).click();
    await screen.getByText('Text message').click();
    await screen.getByRole('button', { name: 'Undo' }).click();
    await expect.element(screen.getByRole('checkbox', { name: 'Mail' })).toBeChecked();
    await expect.element(screen.getByRole('checkbox', { name: 'Text message' })).not.toBeChecked();
  });

  test('has a box for all of them, which leaves a disabled one alone', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <CheckboxGroup aria-label="Ways" items={ways} selectAll defaultValue={['mail']} onValueChange={onValueChange} />,
    );
    const all = screen.getByRole('checkbox', { name: 'Select all' });
    const drawing = (): string | undefined =>
      slot('checkbox-group-all').querySelector<HTMLElement>('[data-slot="icon"]')?.dataset['icon'];
    await expect.element(all).toHaveAttribute('aria-checked', 'mixed');
    expect(drawing()).toBe('checkMixed');
    await all.click();
    expect(onValueChange).toHaveBeenLastCalledWith(['mail', 'text']);
    // With a disabled one that is off, it can only be on for the ones that people can reach.
    await all.click();
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    await expect.element(all).toHaveAttribute('aria-checked', 'false');
    // Base UI remembers what people had chosen themselves, and brings it back before it starts again.
    await all.click();
    expect(onValueChange).toHaveBeenLastCalledWith(['mail']);
    await all.click();
    expect(onValueChange).toHaveBeenLastCalledWith(['mail', 'text']);
  });

  test('switches all of them on and off when nothing was on', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <CheckboxGroup aria-label="Ways" items={ways} selectAll onValueChange={onValueChange} />,
    );
    const all = screen.getByRole('checkbox', { name: 'Select all' });
    await all.click();
    await all.click();
    await all.click();
    expect(onValueChange.mock.calls).toEqual([[['mail', 'text']], [[]], [['mail', 'text']]]);
  });

  test('shows a check on that box when every option is on', async () => {
    const screen = await renderIn(
      design,
      <CheckboxGroup aria-label="Ways" items={ways.slice(0, 2)} selectAll="Every way" defaultValue={['mail']} />,
    );
    await screen.getByText('Text message').click();
    const all = screen.getByRole('checkbox', { name: 'Every way' });
    await expect.element(all).toHaveAttribute('aria-checked', 'true');
    expect(slot('checkbox-group-all').querySelector('[data-icon="check"]')).not.toBeNull();
  });

  test('changes nothing when it is read-only, also with the box for all of them', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <CheckboxGroup
        aria-label="Ways"
        items={ways}
        selectAll
        readOnly
        defaultValue={['mail']}
        onValueChange={onValueChange}
      />,
    );
    await screen.getByText('Select all').click();
    await screen.getByText('Text message').click();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('takes its name from the fieldset around it, and is off with it', async () => {
    const screen = await renderIn(
      design,
      <Fieldset legend="Ways to hear from us" disabled>
        <CheckboxGroup items={ways} />
      </Fieldset>,
    );
    // The fieldset is a group with the same name.
    await expect.element(screen.getByRole('group', { name: 'Ways to hear from us' }).nth(1)).toBeInTheDocument();
    for (const name of ['Mail', 'Text message', 'Post']) {
      // oxlint-disable-next-line no-await-in-loop -- There is one page.
      await expect.element(screen.getByRole('checkbox', { name })).toBeDisabled();
    }
  });

  test('that is required asks for an option that people can press, in words about the group', async () => {
    const onFormSubmit = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const last = [...ways].toReversed();
    const screen = await renderIn(
      design,
      <>
        <Form onFormSubmit={onFormSubmit}>
          <Field label="Ways" name="ways" required>
            <CheckboxGroup items={last} />
          </Field>
          <Button type="submit">Send</Button>
        </Form>
        <form onSubmit={onSubmit}>
          <CheckboxGroup aria-label="Plain" items={last} name="plain" required />
          <button type="submit">Send the plain one</button>
        </form>
      </>,
      { strings: { chooseAtLeastOne: 'Kies er een.' } },
    );
    await screen.getByRole('button', { name: 'Send', exact: true }).click();
    await expect.poll(() => slots('field-error-text').map((text) => text.textContent)).toEqual(['Kies er een.']);
    const group = screen.getByRole('group', { name: 'Ways' });
    await expect.element(group.getByRole('checkbox', { name: 'Text message' })).toHaveFocus();
    // The group needs a choice, not the first option.
    expect(document.querySelectorAll('[role="checkbox"][aria-required]')).toHaveLength(0);
    expect(onFormSubmit).not.toHaveBeenCalled();

    const plain = screen.getByRole('group', { name: 'Plain' });
    const said = (): string[] => [
      ...new Set(
        [...document.querySelectorAll<HTMLInputElement>('input[name="plain"]')].map((i) => i.validationMessage),
      ),
    ];
    expect(said().toSorted()).toEqual(['', 'Kies er een.']);
    await screen.getByText('Send the plain one').click();
    expect(onSubmit).not.toHaveBeenCalled();
    await plain.getByRole('checkbox', { name: 'Mail' }).click();
    expect(said()).toEqual(['']);
    await screen.getByText('Send the plain one').click();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  test('keeps what people chose before a search made the list shorter', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <CheckboxGroup
        aria-label="Ways"
        items={ways.slice(1)}
        selectAll
        value={['gone', 'mail']}
        onValueChange={onValueChange}
      />,
    );
    const all = screen.getByRole('checkbox', { name: 'Select all' });
    await expect.element(all).toHaveAttribute('aria-checked', 'false');
    await all.click();
    await screen.getByText('Text message').click();
    expect(onValueChange.mock.calls).toEqual([[['text', 'gone', 'mail']], [['text', 'gone', 'mail']]]);
  });
});
