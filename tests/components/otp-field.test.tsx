import { Button, DesignProvider, Field, Form, OtpField } from '@helico-tech/ui';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pasteText } from '../support/paste';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

const boxes = (): HTMLInputElement[] => slots('otp-field-input') as HTMLInputElement[];
const code = (): string =>
  boxes()
    .map(({ value }) => value || '_')
    .join('');
const place = (): number => boxes().indexOf(document.activeElement as HTMLInputElement);

describe.each(designs)('OtpField in $id', (design) => {
  test('is one stop with the name of the field, and goes on by itself', async () => {
    const onComplete = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Field label="Code" description="On your phone.">
          <OtpField length={4} onComplete={onComplete} />
        </Field>
        <Button>Next</Button>
      </>,
    );
    await expect.element(screen.getByRole('group', { name: 'Code' })).toHaveAccessibleDescription('On your phone.');
    await expect.element(screen.getByRole('textbox', { name: 'Code' })).toBeVisible();
    await expect.element(screen.getByRole('textbox', { name: 'Character 2 of 4' })).toBeVisible();
    await pressTab();
    expect(place()).toBe(0);
    await userEvent.keyboard('14x02');
    await expect.poll(code).toBe('1402');
    expect(onComplete.mock.calls).toEqual([['1402']]);
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  test.each(['140 214', '140-214', ' 1 4 0 2 1 4\n'])('one paste of %j fills all of it', async (text) => {
    const onComplete = vi.fn();
    await renderIn(design, <OtpField aria-label="Code" groups={[3, 3]} onComplete={onComplete} />);
    boxes()[0]!.focus();
    pasteText(text);
    await expect.poll(code).toBe('140214');
    expect(onComplete.mock.calls).toEqual([['140214']]);
    expect(slots('otp-field-separator')).toHaveLength(1);
    // The same code again is no news.
    pasteText(text);
    await settle();
    expect(onComplete).toHaveBeenCalledOnce();
  });

  test.each(['140214', '140 214', '140-214'])('a phone that fills in %j fills all of it', async (text) => {
    const onComplete = vi.fn();
    await renderIn(design, <OtpField aria-label="Code" onComplete={onComplete} />);
    expect(boxes()[0]!.autocomplete).toBe('one-time-code');
    await userEvent.fill(boxes()[0]!, text);
    await expect.poll(code).toBe('140214');
    expect(onComplete.mock.calls).toEqual([['140214']]);
  });

  test('tells each code that is complete, and not what the app fills in', async () => {
    const onComplete = vi.fn();
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <OtpField
        aria-label="Code"
        length={3}
        defaultValue="123"
        onValueChange={onValueChange}
        onComplete={onComplete}
      />,
    );
    await settle();
    expect(onComplete).not.toHaveBeenCalled();
    await userEvent.click(boxes()[1]!);
    await userEvent.keyboard('9');
    await expect.poll(code).toBe('193');
    expect(onComplete.mock.calls).toEqual([['193']]);
    await userEvent.keyboard('{End}{Backspace}');
    await expect.poll(code).toBe('19_');
    await userEvent.keyboard('{End}3');
    await expect.poll(() => onComplete.mock.calls).toEqual([['193'], ['193']]);
    expect(onValueChange).toHaveBeenLastCalledWith('193');
  });

  test('takes letters as capitals', async () => {
    const onComplete = vi.fn();
    await renderIn(design, <OtpField aria-label="Code" kind="letters" length={4} onComplete={onComplete} />);
    boxes()[0]!.focus();
    await userEvent.keyboard('k4t2');
    await expect.poll(() => onComplete.mock.calls).toEqual([['K4T2']]);
    expect(code()).toBe('K4T2');
  });

  test('has the code in the form when it is complete, and a reset empties it', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Code" name="code" required>
          <OtpField length={4} onComplete={() => document.querySelector('form')!.requestSubmit()} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(place).toBe(0);
    expect(boxes()[0]!.getAttribute('aria-invalid')).toBe('true');
    await userEvent.keyboard('1402');
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ code: '1402' }]]);
    expect(new FormData(document.querySelector('form')!).get('code')).toBe('1402');
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(code).toBe('____');
  });

  test('goes back to its first value in a form of the browser, and shows what the app holds', async () => {
    function Held(): React.ReactElement {
      const [value, setValue] = React.useState('12');
      return (
        <form>
          <OtpField aria-label="One" name="one" length={2} defaultValue="77" />
          <OtpField
            aria-label="Two"
            length={2}
            value={value}
            onValueChange={(next) => setValue(next.replace('9', ''))}
          />
          <Button type="reset">Again</Button>
        </form>
      );
    }
    const screen = await renderIn(design, <Held />);
    await userEvent.click(boxes()[0]!);
    await userEvent.keyboard('3');
    await expect.poll(code).toBe('3712');
    await userEvent.click(boxes()[2]!);
    await userEvent.keyboard('9');
    await expect.poll(code).toBe('372_');
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(code).toBe('772_');
    expect(new FormData(document.querySelector('form')!).get('one')).toBe('77');
  });

  test('reads from left to right on every page, and fits on a phone', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <OtpField aria-label="Code" length={8} groups={[4, 4]} defaultValue="12" />
      </div>,
      { direction: 'rtl' },
    );
    const lefts = boxes().map((box) => box.getBoundingClientRect().left);
    expect(lefts).toEqual(lefts.toSorted((a, b) => a - b));
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    // It starts where the other fields on the page start.
    expect(slot('otp-field').getBoundingClientRect().right).toBeCloseTo(304, 0);
    await userEvent.click(boxes()[0]!);
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(place).toBe(1);
  });

  test('cannot be changed while it is read-only or disabled, and can hide its code', async () => {
    const screen = await renderIn(
      design,
      <>
        <OtpField aria-label="Read" length={2} readOnly defaultValue="12" />
        <OtpField aria-label="Off" length={2} disabled invalid mask defaultValue="12" />
      </>,
    );
    await userEvent.click(boxes()[0]!);
    await userEvent.keyboard('9');
    await settle();
    expect(code()).toBe('1212');
    await expect.element(screen.getByRole('group', { name: 'Off' })).toHaveAttribute('data-disabled');
    expect(boxes()[2]!.disabled).toBe(true);
    expect(boxes()[2]!.type).toBe('password');
    expect(slots('field-frame')[2]!.dataset['invalid']).toBe('');
  });

  test('gives its first box to the ref, and has no visible second field in the HTML of a server', async () => {
    const ref = React.createRef<HTMLInputElement>();
    await renderIn(design, <OtpField ref={ref} aria-label="Code" name="code" />);
    expect(ref.current).toBe(boxes()[0]);
    const html = renderToString(
      <DesignProvider design={design}>
        <OtpField aria-label="Code" name="code" defaultValue="140214" />
      </DesignProvider>,
    );
    expect(html.match(/data-slot="otp-field-input"/g)).toHaveLength(6);
  });

  test('has one place for a code that a phone fills in, and all of a message fits there', async () => {
    await renderIn(
      design,
      <Field label="Code" name="code">
        <OtpField />
      </Field>,
    );
    const targets = [...document.querySelectorAll<HTMLInputElement>('input[autocomplete="one-time-code"]')];
    expect(targets).toEqual([boxes()[0]]);
    expect(targets[0]!.maxLength).toBeGreaterThanOrEqual('1-2-3-4-5-6'.length);
  });
});
