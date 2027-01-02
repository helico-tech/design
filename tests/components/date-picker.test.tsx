import { Button, Field, Form } from '@helico-tech/ui';
import { DatePicker } from '@helico-tech/ui/date';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settle, slot, slots } from '../support/render';

const now = '2026-03-29T09:41';
const british = { locale: 'en-GB', timeZone: 'Europe/Amsterdam' };
const parts = (): HTMLInputElement[] => slots('date-field-part') as HTMLInputElement[];
const shown = (): string =>
  parts()
    .slice(0, 5)
    .map(({ value }) => value || '_')
    .join(' ');
const day = (text: string): HTMLElement => slots('calendar-day').find(({ textContent }) => textContent === text)!;
const isOpen = (): boolean => document.querySelector('[data-slot="popover"][data-open]') !== null;

describe.each(designs)('DatePicker in $id', (design) => {
  test('typing and choosing are the same value', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Departure">
        <DatePicker now={now} onValueChange={onValueChange} />
      </Field>,
      british,
    );
    const button = screen.getByRole('button', { name: 'Choose a date' });
    await button.click();
    await expect.poll(() => document.activeElement?.textContent).toBe('29');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(isOpen).toBe(false);
    expect(shown()).toBe('05 04 2026');
    await expect.element(button).toHaveFocus();
    parts()[0]!.focus();
    await userEvent.keyboard('17');
    expect(onValueChange.mock.calls).toEqual([['2026-04-05'], ['2026-04-17']]);
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(isOpen).toBe(true);
    await expect.poll(() => document.activeElement?.textContent).toBe('17');
    await userEvent.keyboard('{Escape}');
    await expect.poll(isOpen).toBe(false);
  });

  test('does not offer what is out of its limits, and has quick choices', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <DatePicker
        aria-label="Day"
        now={now}
        min="2026-03-20"
        disabledDates={['2026-03-25']}
        presets={[
          { label: 'Today', value: (time) => time.slice(0, 10) },
          { label: 'Season', value: '2026-04-01' },
        ]}
        defaultValue="2026-03-29"
        onValueChange={onValueChange}
      />,
      british,
    );
    await screen.getByRole('button', { name: 'Choose a date' }).click();
    await expect.element(screen.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'true');
    expect(day('19').getAttribute('aria-disabled')).toBe('true');
    day('25').click();
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Season' }).click();
    await expect.poll(isOpen).toBe(false);
    expect(onValueChange.mock.calls).toEqual([['2026-04-01']]);
  });

  test('with a time it stays open, and both halves wait for each other', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <DatePicker aria-label="Call" granularity="minute" now={now} onValueChange={onValueChange} />,
      british,
    );
    await screen.getByRole('button', { name: 'Choose a date' }).click();
    await userEvent.click(day('12'));
    expect(shown()).toBe('12 03 2026 _ _');
    expect(onValueChange).not.toHaveBeenCalled();
    await screen.getByRole('group', { name: 'Time' }).getByRole('spinbutton', { name: 'hour' }).click();
    await userEvent.keyboard('0941');
    expect(onValueChange.mock.calls).toEqual([['2026-03-12T09:41']]);
    await userEvent.click(day('13'));
    expect(onValueChange).toHaveBeenLastCalledWith('2026-03-13T09:41');
    expect(isOpen()).toBe(true);
  });

  test('is one field of a form, and an open calendar sends nothing of its own', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Day" name="day" required>
          <DatePicker now={now} granularity="month" />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
      british,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(isOpen).toBe(true);
    await userEvent.click(day('May'));
    await expect.poll(isOpen).toBe(false);
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ day: '2026-05' }]]);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(shown).toBe('_ _');
  });

  test('on a phone it is a sheet with a title', async () => {
    await page.viewport(390, 760);
    const screen = await renderIn(design, <DatePicker aria-label="Day" now={now} />, british);
    await screen.getByRole('button', { name: 'Choose a date' }).click();
    await expect.element(screen.getByRole('dialog', { name: 'Choose a date' })).toBeVisible();
    expect(slot('drawer').dataset['side']).toBe('bottom');
    await userEvent.click(day('12'));
    await expect.poll(() => document.querySelector('[data-slot="drawer"][data-open]')).toBeNull();
    expect(shown()).toBe('12 03 2026');
  });

  test('the app can hold it open, and one that is off does not open', async () => {
    const onOpenChange = vi.fn();
    function Page(): React.ReactElement {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <DatePicker
            aria-label="Held"
            now={now}
            open={open}
            onOpenChange={(next) => {
              onOpenChange(next);
              setOpen(next);
            }}
          />
          <DatePicker aria-label="Off" now={now} disabled />
        </>
      );
    }
    const screen = await renderIn(design, <Page />, british);
    await expect.element(screen.getByRole('button', { name: 'Choose a date' }).nth(1)).toBeDisabled();
    await screen.getByRole('button', { name: 'Choose a date' }).first().click();
    await userEvent.click(day('12'));
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  test('the time in the popup says itself what is wrong with it', async () => {
    const screen = await renderIn(
      design,
      <DatePicker
        aria-label="Call"
        granularity="minute"
        now="2026-03-29T09:41"
        min="2026-03-29T03:30"
        defaultValue="2026-03-29T04:30"
        defaultOpen
      />,
      { locale: 'en-GB', timeZone: 'Europe/Amsterdam' },
    );
    const hour = (): HTMLElement => document.querySelector<HTMLElement>('[data-slot="time-field"] [data-unit="hour"]')!;
    await expect.poll(hour).toBeTruthy();
    hour().focus();
    await userEvent.keyboard('01');
    expect(hour().getAttribute('aria-invalid')).toBe('true');
    await expect.element(screen.getByRole('group', { name: 'Time' })).toHaveAccessibleDescription(/03:30 or later/);
  });
});
