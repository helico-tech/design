import { Button, DesignProvider, Field, Form, PasswordField } from '@helico-tech/ui';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const input = (): HTMLInputElement => slot('text-field-input') as HTMLInputElement;
const said = (): string => document.querySelector('[data-slot="password-field"] > output')!.textContent;
const capsLock = (type: 'keydown' | 'keyup', isOn: boolean): boolean =>
  input().dispatchEvent(new KeyboardEvent(type, { key: 'a', bubbles: true, modifierCapsLock: isOn }));

describe.each(designs)('PasswordField in $id', (design) => {
  test('shows and hides what people type, and the cursor stays', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Password">
        <PasswordField onValueChange={(value) => onValueChange(value)} />
      </Field>,
    );
    await screen.getByText('Password', { exact: true }).click();
    await userEvent.keyboard('ferry');
    expect(onValueChange).toHaveBeenLastCalledWith('ferry');
    expect(input().type).toBe('password');
    input().setSelectionRange(2, 2);
    await screen.getByRole('button', { name: 'Show Password' }).click();
    expect(input().type).toBe('text');
    expect(document.activeElement).toBe(input());
    expect(input().selectionStart).toBe(2);
    expect(said()).toBe('Password: visible');
    await userEvent.keyboard('X');
    expect(input().value).toBe('feXrry');
    await screen.getByRole('button', { name: 'Hide Password' }).click();
    expect(input().type).toBe('password');
    expect(input().selectionStart).toBe(3);
    expect(said()).toBe('Password: hidden');
  });

  test('works with the keyboard, and the button does not send the form', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <PasswordField aria-label="Password" defaultValue="ferry" />
      </form>,
    );
    await pressTab();
    expect(document.activeElement).toBe(input());
    await pressTab();
    const button = screen.getByRole('button', { name: 'Show Password' });
    await expect.element(button).toHaveFocus();
    await expect.element(button).not.toHaveAttribute('aria-pressed');
    await userEvent.keyboard(' ');
    expect(input().type).toBe('text');
    expect(document.activeElement).toBe(slot('password-field-toggle'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('goes along with a form, hides itself then, and a reset empties it', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Password" name="password" required>
          <PasswordField />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => document.activeElement).toBe(input());
    expect(input().getAttribute('aria-invalid')).toBe('true');
    await userEvent.keyboard('ferry');
    await screen.getByRole('button', { name: 'Show Password' }).click();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ password: 'ferry' }]]);
    expect(input().type).toBe('password');
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(() => input().value).toBe('');
  });

  test('says that Caps Lock is on, as long as people type', async () => {
    await renderIn(design, <PasswordField aria-label="Password" />);
    input().focus();
    capsLock('keydown', true);
    await expect.poll(said).toBe('Caps Lock is on');
    expect(slot('password-field-hint').textContent).toBe('Caps Lock is on');
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    capsLock('keyup', false);
    await expect.poll(() => slots('password-field-hint').length).toBe(0);
    capsLock('keydown', true);
    await expect.poll(() => slots('password-field-hint').length).toBe(1);
    input().blur();
    await expect.poll(() => slots('password-field-hint').length).toBe(0);
  });

  test('says how good a new password is, and which rules it keeps', async () => {
    function New(): React.ReactElement {
      const [password, setPassword] = React.useState('');
      return (
        <Field label="New password" description="You need it on board.">
          <PasswordField
            value={password}
            onValueChange={(next) => setPassword(next)}
            strength={password === '' ? undefined : { value: 1, label: 'Easy to guess', tone: 'danger' }}
            rules={[
              { label: 'At least 4 characters', met: password.length >= 4 },
              { label: 'A digit', met: /\d/.test(password) },
            ]}
          />
        </Field>
      );
    }
    const screen = await renderIn(design, <New />);
    expect(input().autocomplete).toBe('new-password');
    expect(slots('meter')).toHaveLength(0);
    await userEvent.type(input(), 'ferry');
    await expect
      .element(input())
      .toHaveAccessibleDescription(/At least 4 characters ?, done A digit ?, not yet.*You need it on board\./);
    await expect
      .element(screen.getByRole('meter', { name: 'Strength' }))
      .toHaveAttribute('aria-valuetext', expect.stringContaining('Easy to guess'));
    expect(slot('meter-message').textContent).toBe('Easy to guess');
    expect(slots('password-field-rule').map((rule) => 'complete' in rule.dataset)).toEqual([true, false]);
  });

  test('is for signing in without them, and the app can say something else', async () => {
    await renderIn(
      design,
      <>
        <PasswordField aria-label="One" />
        <PasswordField aria-label="Two" autoComplete="off" disabled defaultValue="ferry" />
        <PasswordField aria-label="Three" readOnly defaultValue="ferry" />
      </>,
    );
    const inputs = slots('text-field-input') as HTMLInputElement[];
    expect(inputs.map((one) => one.autocomplete)).toEqual(['current-password', 'off', 'current-password']);
    expect(inputs[1]!.disabled).toBe(true);
    const [, off, readOnly] = slots('password-field-toggle') as HTMLButtonElement[];
    expect(off!.disabled).toBe(true);
    readOnly!.click();
    await expect.poll(() => inputs[2]!.type).toBe('text');
    expect(slots('field-frame').map(({ dataset }) => [dataset['disabled'], dataset['readonly']])).toEqual([
      [undefined, undefined],
      ['', undefined],
      [undefined, ''],
    ]);
  });

  test('fits on a phone, also from right to left', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <PasswordField
          aria-label="Password"
          strength={{ value: 1, label: 'Donaudampfschifffahrtsgesellschaftskapitän' }}
          rules={[{ label: 'Donaudampfschifffahrtsgesellschaftskapitänsmütze', met: false }]}
        />
      </div>,
      { direction: 'rtl' },
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    const [field, button] = [input().getBoundingClientRect(), slot('password-field-toggle').getBoundingClientRect()];
    expect(button.right).toBeLessThanOrEqual(field.left + 1);
  });

  test('has no style in the HTML of a server', () => {
    const html = renderToString(
      <DesignProvider design={design}>
        <PasswordField aria-label="Password" />
      </DesignProvider>,
    );
    expect(html).toContain('type="password"');
    expect(html).not.toMatch(/style[=>]/);
  });

  test('keeps the side from which people select, so that Shift goes on with it', async () => {
    const screen = await renderIn(design, <PasswordField aria-label="Password" defaultValue="geheim" />);
    const field = screen.getByLabelText('Password', { exact: true }).element() as HTMLInputElement;
    field.focus();
    field.setSelectionRange(1, 4, 'backward');
    await screen.getByRole('button', { name: /^Show/ }).click();
    await expect.poll(() => field.type).toBe('text');
    expect([field.selectionStart, field.selectionEnd, field.selectionDirection]).toEqual([1, 4, 'backward']);
  });
});
