import { Button, Field, Form } from '@helico-tech/ui';
import { RecurrenceEditor } from '@helico-tech/ui/date';
import { renderToString } from 'react-dom/server';
import { DesignProvider } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { type Locator, page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { openPopups, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const now = '2026-03-29T09:41';
const british = { locale: 'en-GB', timeZone: 'Europe/Amsterdam' };
const sentence = (): string => slot('recurrence-editor-summary').textContent;
/** Browsers do not agree about the commas in a date. */
const dates = (): string => slot('recurrence-editor-dates').textContent.replaceAll(',', '');
const choose = async (select: Locator, option: string): Promise<void> => {
  await select.click();
  await page.getByRole('option', { name: option }).click();
  await expect.poll(openPopups).toBe(0);
};

describe.each(designs)('RecurrenceEditor in $id', (design) => {
  test('shows an error from its Field on the primary control', async () => {
    const screen = await renderIn(
      design,
      <Field label="Maintenance" error="Choose a different rule.">
        <RecurrenceEditor start="2026-03-31" now={now} />
      </Field>,
      british,
    );
    const repeat = screen.getByRole('combobox', { name: 'Repeat' });
    await expect.element(repeat).toHaveAttribute('aria-invalid', 'true');
    await expect.element(repeat).toHaveAttribute('data-invalid');
  });

  test('makes every second Tuesday until a day, as text, as a sentence and with its next dates', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Maintenance">
        <RecurrenceEditor start="2026-03-31" now={now} onValueChange={onValueChange} />
      </Field>,
      british,
    );
    await expect.element(screen.getByRole('group', { name: 'Maintenance' })).toBeVisible();
    await choose(screen.getByRole('combobox', { name: 'Repeat' }), 'Every week');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'FREQ=WEEKLY;BYDAY=TU',
      expect.objectContaining({ freq: 'weekly', weekdays: [2] }),
    );
    expect(slot('number-field-unit').textContent).toBe('week');
    await screen.getByRole('textbox', { name: 'Every' }).fill('2');
    expect(slot('number-field-unit').textContent).toBe('weeks');
    await choose(screen.getByRole('combobox', { name: 'Ends' }), 'On a day');
    expect(sentence()).toBe('Every 2 weeks on Tuesday, until 30 June 2026');
    (slots('date-field-part')[0] as HTMLElement).focus();
    await userEvent.keyboard('29052026');
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=WEEKLY;INTERVAL=2;BYDAY=TU;UNTIL=20260529');
    expect(sentence()).toBe('Every 2 weeks on Tuesday, until 29 May 2026');
    expect(dates()).toBe('Next: Tue 31 Mar 2026 · Tue 14 Apr 2026 · Tue 28 Apr 2026');
  });

  test('has the days of a week, and the last one that is on stays on', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <RecurrenceEditor
        aria-label="Repeat"
        start="2026-03-31"
        now={now}
        defaultValue="FREQ=WEEKLY;BYDAY=TU"
        onValueChange={onValueChange}
      />,
      british,
    );
    const group = screen.getByRole('group', { name: 'On', exact: true });
    const label = screen.getByText('On', { exact: true }).element();
    expect(label.tagName).not.toBe('LABEL');
    expect(group.element().getAttribute('aria-labelledby')).toBe(label.id);
    await group.getByRole('button', { name: 'Tuesday' }).click();
    expect(onValueChange).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Sunday' }).click();
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=WEEKLY;BYDAY=SU,TU');
    expect(sentence()).toBe('Every week on Tuesday and Sunday');
  });

  test('says a day of the month in the ways that there are', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <RecurrenceEditor
        aria-label="Repeat"
        start="2026-03-31"
        now={now}
        defaultValue="FREQ=MONTHLY"
        onValueChange={onValueChange}
      />,
      british,
    );
    expect(sentence()).toBe('Every month on day 31');
    await choose(screen.getByRole('combobox', { name: 'On', exact: true }), 'The last Tuesday');
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=MONTHLY;BYDAY=-1TU');
    expect(sentence()).toBe('Every month on the last Tuesday');
    await choose(screen.getByRole('combobox', { name: 'On', exact: true }), 'The last day');
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=MONTHLY;BYMONTHDAY=-1');
    await choose(screen.getByRole('combobox', { name: 'Ends' }), 'After a number of times');
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=10');
    await choose(screen.getByRole('combobox', { name: 'Repeat' }), 'Never');
    expect(onValueChange).toHaveBeenLastCalledWith(null, null);
    expect(slots('recurrence-editor-summary')).toHaveLength(0);
  });

  test('keeps what it does not understand, and shows it', async () => {
    const onValueChange = vi.fn();
    const editor = (value: string): React.ReactElement => (
      <RecurrenceEditor aria-label="Repeat" start="2026-03-31" now={now} value={value} onValueChange={onValueChange} />
    );
    const screen = await renderAgainIn(design, editor('FREQ=MONTHLY;BYDAY=MO,TU;BYSETPOS=1'), british);
    expect(slot('recurrence-editor-others').textContent).toContain('BYDAY=MO,TU;BYSETPOS=1');
    expect(slots('recurrence-editor-dates')).toHaveLength(0);
    await choose(screen.getByRole('combobox', { name: 'Ends' }), 'After a number of times');
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=MONTHLY;BYDAY=MO,TU;BYSETPOS=1;COUNT=10');
    await screen.getByRole('button', { name: 'Remove that part' }).click();
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=MONTHLY');
    await screen.rerender(editor('FREQ=MONTHLY'));
    expect(slots('recurrence-editor-others')).toHaveLength(0);
    await expect.poll(() => slot('recurrence-editor').contains(document.activeElement)).toBe(true);
    onValueChange.mockClear();
    await screen.rerender(editor('FREQ=HOURLY;INTERVAL=6'));
    await expect.element(screen.getByRole('combobox', { name: 'Repeat' })).toHaveTextContent('In another way');
    expect(slot('recurrence-editor-others').textContent).toContain('FREQ=HOURLY;INTERVAL=6');
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('an end before the start, or none, does not go out', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Tour" name="rule">
          <RecurrenceEditor start="2026-03-31T09:00" now={now} defaultValue="FREQ=DAILY;UNTIL=20260402T215959Z" />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
      british,
    );
    const send = screen.getByRole('button', { name: 'Send' });
    await send.click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ rule: 'FREQ=DAILY;UNTIL=20260402T215959Z' }]]);
    (slots('date-field-part')[1] as HTMLElement).focus();
    await userEvent.keyboard('3');
    expect(slot('field-message').textContent).toBe('Choose 31 Mar 2026 or later');
    expect(slot('recurrence-editor-dates').textContent).toBe('There are no more dates');
    await send.click();
    await settle();
    expect(onFormSubmit).toHaveBeenCalledOnce();
    // A day that is half gone is no end, and "never" is not what people said.
    await userEvent.click(slots('date-field-part')[1]!);
    await userEvent.keyboard('{Backspace}');
    await send.click();
    await settle();
    expect(onFormSubmit).toHaveBeenCalledOnce();
    expect(slots('date-field-part').length).toBeGreaterThan(0);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(sentence).toBe('Every day, until 2 April 2026');
  });

  test('works with the keyboard alone, and from right to left', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <RecurrenceEditor
        aria-label="Repeat"
        start="2026-03-31"
        now={now}
        defaultValue="FREQ=WEEKLY;BYDAY=TU"
        onValueChange={onValueChange}
      />,
      { ...british, direction: 'rtl' },
    );
    (screen.getByRole('button', { name: 'Tuesday' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(screen.getByRole('button', { name: 'Wednesday' })).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=WEEKLY;BYDAY=TU,WE');
  });

  test('is off as a whole, and a server draws it', async () => {
    const editor = <RecurrenceEditor aria-label="Repeat" disabled start="2026-03-31" defaultValue="FREQ=WEEKLY" />;
    const html = renderToString(
      <DesignProvider design={design} {...british}>
        {editor}
      </DesignProvider>,
    );
    expect(html).toContain('Every week on Tuesday');
    const screen = await renderIn(design, editor, british);
    await expect
      .element(screen.getByRole('group', { name: 'On', exact: true }))
      .toHaveAttribute('aria-disabled', 'true');
    await expect.element(screen.getByRole('button', { name: 'Tuesday' })).toBeDisabled();
    await expect.element(screen.getByRole('combobox', { name: 'Repeat' })).toBeDisabled();
  });

  test('asks nothing about the parts that it does not count itself', async () => {
    const onValueChange = vi.fn();
    const editor = (value: string): React.ReactElement => (
      <RecurrenceEditor aria-label="Repeat" start="2026-07-31" now={now} value={value} onValueChange={onValueChange} />
    );
    const screen = await renderAgainIn(design, editor('FREQ=MONTHLY;BYMONTHDAY=31;BYDAY=-1FR'), british);
    expect(sentence()).toBe('Every month');
    expect(slots('recurrence-editor-dates')).toHaveLength(0);
    expect(screen.getByRole('combobox', { name: 'On', exact: true }).elements()).toHaveLength(0);
    await screen.rerender(editor('FREQ=DAILY;COUNT=3;UNTIL=20260601'));
    expect(slot('recurrence-editor-others').textContent).toContain('COUNT=3;UNTIL=20260601');
    expect(screen.getByRole('combobox', { name: 'Ends' }).elements()).toHaveLength(0);
    await screen.getByRole('button', { name: 'Remove that part' }).click();
    expect(onValueChange.mock.lastCall![0]).toBe('FREQ=DAILY');
  });

  test('a date of today that is over is not the next one', async () => {
    await renderIn(
      design,
      <RecurrenceEditor aria-label="Repeat" start="2026-03-28T09:00" now={now} defaultValue="FREQ=DAILY;COUNT=3" />,
      british,
    );
    expect(dates()).toBe('Next: Mon 30 Mar 2026');
  });
});
