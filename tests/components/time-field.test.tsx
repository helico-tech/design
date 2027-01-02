import { Button, Field, Form } from '@helico-tech/ui';
import { TimeField } from '@helico-tech/ui/date';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pasteText } from '../support/paste';
import { renderAgainIn, renderIn, settle, slots } from '../support/render';

const now = '2026-03-29T09:41';
const british = { locale: 'en-GB', timeZone: 'Europe/Amsterdam' };
const american = { ...british, locale: 'en-US' };
const parts = (): HTMLInputElement[] => slots('date-field-part') as HTMLInputElement[];
const shown = (): string =>
  parts()
    .map(({ value }) => value || '_')
    .join(' ');
const message = (): string => slots('date-field-message')[0]?.textContent ?? '';

describe.each(designs)('TimeField in $id', (design) => {
  test('takes a time by the clock of the language', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Departure">
        <TimeField now={now} onValueChange={onValueChange} />
      </Field>,
      american,
    );
    await screen.getByText('Departure').click();
    await userEvent.keyboard('941p');
    expect(shown()).toBe('9 41 PM');
    expect(onValueChange.mock.calls).toEqual([['21:41']]);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}12');
    expect(onValueChange).toHaveBeenLastCalledWith('12:41');
    await userEvent.keyboard('{ArrowRight}a');
    expect(onValueChange).toHaveBeenLastCalledWith('00:41');
    pasteText('17:05');
    await expect.poll(shown).toBe('5 05 PM');
  });

  test('goes in steps with the arrows, and people can type every minute', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <TimeField aria-label="Time" step={15} now={now} onValueChange={onValueChange} defaultValue="09:41" />,
      british,
    );
    parts()[1]!.focus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');
    expect(onValueChange.mock.calls.flat()).toEqual(['09:45', '10:00', '09:45']);
    await userEvent.keyboard('07');
    expect(onValueChange).toHaveBeenLastCalledWith('09:07');
    parts()[0]!.focus();
    await userEvent.keyboard('25');
    expect(shown()).toBe('25 07');
    expect(message()).toBe('This time does not exist');
  });

  test('has an error for the hour that never comes on that day, and not on another one', async () => {
    const screen = await renderIn(
      design,
      <>
        <TimeField aria-label="Night" date="2026-03-29" now={now} defaultValue="02:30" />
        <TimeField aria-label="Next night" date="2026-03-30" now={now} defaultValue="02:30" />
      </>,
      british,
    );
    await expect
      .element(screen.getByRole('group', { name: 'Night', exact: true }))
      .toHaveAccessibleDescription('This time does not exist: the clocks go forward over it');
    expect(slots('date-field-message')).toHaveLength(1);
  });

  test('has a list of times, which a letter or an arrow goes through', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <TimeField
        aria-label="Time"
        options
        min="09:00"
        max="17:30"
        now={now}
        defaultValue="10:00"
        onValueChange={onValueChange}
      />,
      british,
    );
    const button = screen.getByRole('button', { name: 'Choose a time' });
    await button.click();
    await userEvent.keyboard('{Home}{ArrowDown}{Enter}');
    await expect.poll(() => onValueChange.mock.calls).toEqual([['09:30']]);
    expect(shown()).toBe('09 30');
    await expect.element(button).toHaveFocus();
    parts()[0]!.focus();
    await userEvent.keyboard('18');
    expect(message()).toBe('Choose 17:30 or earlier');
  });

  test('goes along with a form, and is off as a whole', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="From" name="from" required>
          <TimeField now={now} options={['08:00', '20:15']} />
        </Field>
        <Field label="To" name="to" disabled>
          <TimeField now={now} options={['08:00']} defaultValue="08:00" />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
      british,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Choose a time' }).first().click();
    await screen.getByRole('menuitemradio', { name: '20:15' }).click();
    await expect.poll(() => slots('menu').filter((menu) => menu.hasAttribute('data-open')).length).toBe(0);
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ from: '20:15' }]]);
    await expect.element(screen.getByRole('button', { name: 'Choose a time' }).nth(1)).toBeDisabled();
    expect(slots('field-error')).toEqual([]);
  });

  test('the arrows and the list have the same times, which start at the first one', async () => {
    const onValueChange = vi.fn();
    const screen = await renderAgainIn(
      design,
      <TimeField
        aria-label="Starts"
        options
        now={now}
        min="09:10"
        max="17:00"
        step={15}
        defaultValue="09:10"
        onValueChange={onValueChange}
      />,
      british,
    );
    parts()[1]!.focus();
    for (const time of ['09:25', '09:40', '09:55', '10:10']) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await userEvent.keyboard('{ArrowUp}');
      expect(onValueChange).toHaveBeenLastCalledWith(time);
    }
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(onValueChange).toHaveBeenLastCalledWith('16:55');
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith('09:10');
    await screen.rerender(
      <TimeField
        key="other"
        aria-label="Ends"
        now={now}
        step={11}
        defaultValue="09:55"
        onValueChange={onValueChange}
      />,
    );
    parts()[1]!.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith('10:05');
  });
});
