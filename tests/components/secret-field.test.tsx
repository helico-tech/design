import { Button, DesignProvider, Field, Form, SecretField, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

afterEach(() => {
  vi.restoreAllMocks();
});
const input = (): HTMLInputElement => slot('text-field-input') as HTMLInputElement;
const said = (): string => document.querySelector('[data-slot="secret-field"] > output')!.textContent;

describe.each(designs)('SecretField in $id', (design) => {
  test('is not in the page before people ask for it', async () => {
    const field = (
      <Field label="Token">
        <SecretField value="4f9a1c" />
      </Field>
    );
    const html = renderToString(<DesignProvider design={design}>{field}</DesignProvider>);
    expect(html).not.toContain('4f9a1c');
    expect(html).not.toContain('style=');
    const screen = await renderIn(design, field);
    expect(document.documentElement.outerHTML).not.toContain('4f9a1c');
    expect(input().value).toBe('•'.repeat(12));
    const secret = screen.getByRole('textbox', { name: 'Token' });
    await expect.element(secret).toHaveAccessibleDescription('Token: hidden');
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await expect.element(secret).toHaveValue('4f9a1c');
    await expect.element(secret).not.toHaveAccessibleDescription('Token: hidden');
    expect(said()).toBe('Token: visible');
    await screen.getByRole('button', { name: 'Hide Token' }).click();
    expect(document.documentElement.outerHTML).not.toContain('4f9a1c');
    expect(input().value).toBe('•'.repeat(12));
    expect(said()).toBe('Token: hidden');
  });

  test('copies without showing it', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const onCopy = vi.fn();
    const screen = await renderIn(design, <SecretField aria-label="Token" value="4f9a1c" onCopy={onCopy} />);
    await screen.getByRole('button', { name: 'Copy Token' }).click();
    expect(write).toHaveBeenCalledWith('4f9a1c');
    await expect.poll(() => onCopy.mock.calls.length).toBe(1);
    expect(input().value).toBe('•'.repeat(12));
  });

  test('gets it only when people ask, and asks again after it was hidden', async () => {
    let answer = (_secret: string): void => undefined;
    const value = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          answer = resolve;
        }),
    );
    const screen = await renderIn(design, <SecretField aria-label="Token" value={value} />);
    expect(value).not.toHaveBeenCalled();
    const show = screen.getByRole('button', { name: 'Show Token' });
    await pressTab();
    await pressTab();
    await expect.element(show).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(show).toHaveAttribute('aria-busy', 'true');
    // A second press while it waits does nothing, and the focus stays.
    await userEvent.keyboard('{Enter}');
    expect(value).toHaveBeenCalledOnce();
    answer('4f9a1c');
    await expect.poll(() => input().value).toBe('4f9a1c');
    await expect.element(screen.getByRole('button', { name: 'Hide Token' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => input().value).toBe('•'.repeat(12));
    await userEvent.keyboard('{Enter}');
    expect(value).toHaveBeenCalledTimes(2);
    answer('77');
    await expect.poll(() => input().value).toBe('77');
  });

  test('says it when it did not come, and people can try again', async () => {
    const value = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error('No')).mockResolvedValue('4f9a1c');
    const screen = await renderIn(design, <SecretField aria-label="Token" value={value} />);
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await expect.element(screen.getByRole('alert')).toHaveTextContent('Could not load this');
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await expect.poll(() => input().value).toBe('4f9a1c');
    expect(slots('secret-field-error')).toHaveLength(0);
  });

  test('renews it once at a time, and hides the new one', async () => {
    let done = (): void => undefined;
    const onRotate = vi.fn();
    function Token(): React.ReactElement {
      const [count, setCount] = React.useState(1);
      return (
        <SecretField
          aria-label="Token"
          value={`secret ${count}`}
          onRotate={async () => {
            onRotate();
            await new Promise<void>((resolve) => {
              done = resolve;
            });
            setCount(count + 1);
          }}
        />
      );
    }
    const screen = await renderIn(design, <Token />);
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await expect.poll(() => input().value).toBe('secret 1');
    const renew = screen.getByRole('button', { name: 'Renew Token' });
    await renew.click();
    await expect.element(renew).toHaveAttribute('aria-busy', 'true');
    await userEvent.keyboard('{Enter}');
    expect(onRotate).toHaveBeenCalledOnce();
    done();
    await expect.poll(said).toBe('Token: renewed');
    expect(input().value).toBe('•'.repeat(12));
    await expect.element(renew).toHaveFocus();
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await expect.poll(() => input().value).toBe('secret 2');
  });

  test('says it when it could not be renewed, and keeps the old one', async () => {
    const screen = await renderIn(
      design,
      <SecretField aria-label="Token" value="old" onRotate={() => Promise.reject(new Error('No'))} />,
    );
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await screen.getByRole('button', { name: 'Renew Token' }).click();
    await expect.element(screen.getByRole('alert')).toHaveTextContent('Could not renew this');
    expect(input().value).toBe('old');
  });

  test('has no button for what people may not do', async () => {
    const screen = await renderIn(design, <SecretField aria-label="Token" value="old" copyable={false} disabled />);
    expect(slots('icon-button')).toHaveLength(1);
    await expect.element(screen.getByRole('button', { name: 'Show Token' })).toHaveAttribute('aria-disabled', 'true');
    await expect.element(screen.getByRole('textbox')).toBeDisabled();
  });

  test('fits on a phone, also from right to left', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <SecretField aria-label="Token" value="old" onRotate={() => undefined} />
      </div>,
      { direction: 'rtl' },
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    const box = input().getBoundingClientRect();
    expect(box.width).toBeGreaterThan(60);
    expect(slot('input-group-addon').getBoundingClientRect().right).toBeLessThanOrEqual(box.left + 1);
  });

  test('shows only the secret that people asked for, and not one that comes in its place', async () => {
    const answers: ((secret: string) => void)[] = [];
    const ask = (): Promise<string> => new Promise((resolve) => void answers.push(resolve));
    const first = (): Promise<string> => ask();
    const second = (): Promise<string> => ask();
    const write = vi.spyOn(navigator.clipboard, 'write').mockImplementation(async ([item]) => {
      await item!.getType('text/plain');
    });
    let change: (value: string | (() => Promise<string>)) => void = () => undefined;
    const onCopy = vi.fn();
    function Token(): React.ReactElement {
      const [held, setHeld] = React.useState<{ value: string | (() => Promise<string>) }>({ value: first });
      change = (value) => setHeld({ value });
      return <SecretField aria-label="Token" value={held.value} onCopy={onCopy} />;
    }
    const screen = await renderIn(design, <Token />);
    const show = screen.getByRole('button', { name: 'Show Token' });
    const isBusy = (): string | null => show.element().getAttribute('aria-busy');
    await show.click();
    await expect.poll(isBusy).toBe('true');
    await screen.getByRole('button', { name: 'Copy Token' }).click();
    await expect.poll(() => answers.length).toBe(2);
    change(second);
    // They can ask for the new one at once.
    await expect.poll(isBusy).not.toBe('true');
    await show.click();
    await expect.poll(() => answers.length).toBe(3);
    answers[0]!('old');
    answers[1]!('old');
    await settle();
    expect(input().value).toBe('•'.repeat(12));
    await expect.poll(isBusy).toBe('true');
    expect(write).toHaveBeenCalledOnce();
    expect(onCopy).not.toHaveBeenCalled();
    answers[2]!('new');
    await expect.poll(() => input().value).toBe('new');
    change('9c0de7');
    await expect.poll(() => input().value).toBe('•'.repeat(12));
    expect(document.documentElement.outerHTML).not.toContain('9c0de7');
    await expect.element(show).toBeVisible();
  });

  test('keeps a renewed one hidden, also when the app has it before all is done', async () => {
    let done = (): void => undefined;
    function Token(): React.ReactElement {
      const [value, setValue] = React.useState('one');
      const renew = (): Promise<void> => {
        setValue('two');
        return new Promise((resolve) => {
          done = resolve;
        });
      };
      return <SecretField aria-label="Token" value={value} onRotate={renew} />;
    }
    const screen = await renderIn(design, <Token />);
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await expect.poll(() => input().value).toBe('one');
    const renew = screen.getByRole('button', { name: 'Renew Token' });
    await renew.click();
    await expect.element(renew).toHaveAttribute('aria-busy', 'true');
    expect(input().value).toBe('•'.repeat(12));
    done();
    await expect.poll(said).toBe('Token: renewed');
    expect(input().value).toBe('•'.repeat(12));
  });

  test('never goes into a form, also not in a field with a name', async () => {
    const onFormSubmit = vi.fn();
    const field = (
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Token" name="token">
          <SecretField value="4f9a1c" />
        </Field>
        <Field label="Ship" name="ship">
          <TextField defaultValue="Mette" />
        </Field>
        <Button type="submit">Send</Button>
      </Form>
    );
    expect(renderToString(<DesignProvider design={design}>{field}</DesignProvider>)).not.toContain('name="token"');
    const screen = await renderIn(design, field);
    await screen.getByRole('button', { name: 'Show Token' }).click();
    await expect.element(screen.getByRole('textbox', { name: 'Token' })).toHaveValue('4f9a1c');
    expect([...new FormData(document.querySelector('form')!)]).toEqual([['ship', 'Mette']]);
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
    expect(onFormSubmit.mock.calls[0]![0]).toEqual({ ship: 'Mette' });
  });
});
