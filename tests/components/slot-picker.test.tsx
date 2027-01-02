import { Button, DesignProvider, Field, Form } from '@helico-tech/ui';
import { type Slot, SlotPicker } from '@helico-tech/ui/date';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const now = '2026-03-27T09:41';
const british = { locale: 'en-GB', timeZone: 'Europe/Amsterdam' };
const at = (day: string, ...times: string[]): Slot[] => times.map((time) => ({ start: `${day}T${time}` }));
const monday = at('2026-03-30', '09:00', '09:30', '11:00');
const all = [...monday, ...at('2026-04-02', '14:00')];
const times = (): string[] => slots('radio-option-label').map(({ textContent }) => textContent);
const day = (text: string): HTMLElement => slots('calendar-day').find(({ textContent }) => textContent === text)!;
const part = (name: string): string =>
  document.querySelector(`[data-slot="slot-picker-times"] [data-slot="${name}"]`)!.textContent;
const message = (): string => slots('field-message')[0]?.textContent ?? '';

describe.each(designs)('SlotPicker in $id', (design) => {
  test('shows an error from its Field on the time choices', async () => {
    await renderIn(
      design,
      <Field label="Boarding" error="Choose a different time.">
        <SlotPicker slots={monday} now={now} />
      </Field>,
      british,
    );
    expect(slot('radio-group').hasAttribute('data-invalid')).toBe(true);
  });

  test('puts the message below both the calendar and the times when they fit side by side', async () => {
    await page.viewport(1100, 700);
    await renderIn(
      design,
      <SlotPicker aria-label="Boarding" slots={monday} defaultValue="2026-03-30T25:30" now={now} />,
      british,
    );
    const days = slot('slot-picker-days').getBoundingClientRect();
    const choices = slot('slot-picker-times').getBoundingClientRect();
    const error = slot('field-message').getBoundingClientRect();
    expect(choices.left).toBeGreaterThanOrEqual(days.right);
    expect(error.top).toBeGreaterThanOrEqual(Math.max(days.bottom, choices.bottom));
  });

  test('starts at the first day with a free time, and chooses a day and a time', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Boarding" description="Be there in time.">
        <SlotPicker slots={all} now={now} duration={30} onValueChange={onValueChange} />
      </Field>,
      british,
    );
    await expect
      .element(screen.getByRole('group', { name: 'Boarding' }))
      .toHaveAccessibleDescription('Be there in time.');
    expect(part('field-label')).toMatch(/Monday,? 30 March 2026/);
    expect(part('field-description')).toBe('Times in Central European Summer Time (Amsterdam)');
    expect(times()[0]).toMatch(/09:00.*09:30/);
    expect(day('31').getAttribute('aria-disabled')).toBe('true');
    await screen.getByRole('button', { name: 'Next: April 2026' }).click();
    await userEvent.click(day('2'));
    expect(times()).toHaveLength(1);
    expect(slot('slot-picker').querySelector(':scope > output')!.textContent).toBe('Free times on 2 April 2026: 1');
    await userEvent.click(slot('radio-option-label'));
    expect(onValueChange.mock.calls).toEqual([['2026-04-02T14:00']]);
  });

  test('a time that is taken stays in its place and says so, and new ones wait', async () => {
    const picker = (list: readonly Slot[]): React.ReactElement => (
      <SlotPicker aria-label="Boarding" slots={list} now={now} defaultValue="2026-03-30T09:30" />
    );
    const screen = await renderAgainIn(design, picker(monday), british);
    expect(times()).toEqual(['09:00', '09:30', '11:00']);
    const before = slots('radio-option')[2]!.getBoundingClientRect().top;
    // One is gone without a word, one is taken, and there is one in front.
    await screen.rerender(picker([...at('2026-03-30', '08:00', '11:00'), { start: '2026-03-30T09:30', taken: true }]));
    await expect.element(screen.getByRole('button', { name: 'Show new times: 1' })).toBeVisible();
    expect(times()).toEqual(['09:00', '09:30', '11:00']);
    await expect.element(screen.getByRole('radio', { name: '09:00' })).toBeDisabled();
    await expect.element(screen.getByRole('radio', { name: '09:00' })).toHaveAccessibleDescription(/^No longer free/);
    await expect.element(screen.getByRole('radio', { name: '09:30' })).toBeChecked();
    expect(message()).toBe('The time that you chose is no longer free');
    expect(slots('radio-option')[2]!.getBoundingClientRect().top).toBeGreaterThanOrEqual(before - 1);
    await screen.getByRole('button', { name: 'Show new times: 1' }).click();
    await expect.poll(times).toEqual(['08:00', '09:00', '09:30', '11:00']);
    await expect.element(screen.getByRole('radio', { name: '08:00' })).toHaveFocus();
    await screen.getByText('11:00').click();
    await expect.poll(message).toBe('');
  });

  test('keeps the day when an earlier one comes in, or when its last time goes', async () => {
    const picker = (list: readonly Slot[]): React.ReactElement => (
      <SlotPicker aria-label="Boarding" slots={list} now={now} />
    );
    const screen = await renderAgainIn(design, picker(monday), british);
    await screen.rerender(picker([...at('2026-03-28', '10:00'), ...monday]));
    await settle();
    expect(part('field-label')).toMatch(/30 March/);
    await screen.rerender(picker(at('2026-03-28', '10:00')));
    await expect.element(screen.getByRole('radio', { name: '11:00' })).toBeDisabled();
    expect(times()).toHaveLength(3);
  });

  test('shows a moment in the zone of the page, and the hour that comes twice as two', async () => {
    const list = ['2026-10-25T00:30:00Z', '2026-10-25T01:30:00Z'].map((start) => ({ start }));
    const onValueChange = vi.fn();
    const screen = await renderAgainIn(
      design,
      <SlotPicker aria-label="Call" slots={list} now={now} onValueChange={onValueChange} />,
      british,
    );
    expect(times()).toEqual(['02:30 GMT+2', '02:30 GMT+1']);
    await screen.getByText('02:30 GMT+1').click();
    expect(onValueChange.mock.calls).toEqual([['2026-10-25T01:30:00Z']]);
    await screen.rerender(<SlotPicker aria-label="Call" slots={list} now={now} timeZone="America/New_York" />);
    await expect.poll(times).toEqual(['20:30', '21:30']);
    expect(part('field-label')).toMatch(/24 October/);
  });

  test('waits for the first ones, and says when there are none', async () => {
    const picker = (loading: boolean, list: readonly Slot[] = []): React.ReactElement => (
      <SlotPicker aria-label="Boarding" loading={loading} slots={list} now={now} />
    );
    const screen = await renderAgainIn(design, picker(true), british);
    await expect.element(screen.getByRole('group', { name: 'Boarding' })).toHaveAttribute('aria-busy', 'true');
    await screen.rerender(picker(false));
    await expect.element(screen.getByText('No free times')).toBeVisible();
    await screen.rerender(picker(false, monday));
    await expect.poll(times).toEqual(['09:00', '09:30', '11:00']);
  });

  test('goes along with a form, and not when its time is taken', async () => {
    const onFormSubmit = vi.fn();
    const form = (list: readonly Slot[]): React.ReactElement => (
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Boarding" name="slot" required>
          <SlotPicker slots={list} now={now} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>
    );
    const screen = await renderAgainIn(design, form(monday), british);
    const send = screen.getByRole('button', { name: 'Send' });
    await send.click();
    await expect.element(screen.getByRole('radio', { name: '09:00' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await send.click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ slot: '2026-03-30T09:30' }]]);
    await screen.rerender(form([...at('2026-03-30', '09:00'), { start: '2026-03-30T09:30', taken: true }]));
    await send.click();
    await expect.poll(() => slot('field-error').textContent).toBe('The time that you chose is no longer free');
    expect(onFormSubmit).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.element(screen.getByRole('radio', { name: '09:30' })).not.toBeChecked();
  });

  test('is off as a whole, fits on a phone, and a server without a zone shows no wrong times', async () => {
    await page.viewport(320, 700);
    const screen = await renderIn(design, <SlotPicker aria-label="Off" disabled slots={monday} now={now} />, british);
    await expect.element(screen.getByRole('radio', { name: '09:00' })).toBeDisabled();
    expect(slot('calendar-grid').getBoundingClientRect().right).toBeLessThanOrEqual(320);
    const draw = (timeZone?: string): string =>
      renderToString(
        <DesignProvider design={design} locale="en-GB" timeZone={timeZone}>
          <SlotPicker aria-label="Boarding" slots={[{ start: '2026-03-30T07:00:00Z' }]} now={now} />
        </DesignProvider>,
      );
    expect(draw()).not.toContain('role="radio"');
    expect(draw('Europe/Amsterdam')).toContain('09:00');
  });

  test('a slot that is taken is taken, also while others are on their way', async () => {
    const form = (list: readonly Slot[], loading = false): React.ReactElement => (
      <form>
        <SlotPicker
          aria-label="Boarding"
          name="slot"
          slots={list}
          loading={loading}
          now={now}
          defaultValue="2026-03-30T09:30"
        />
      </form>
    );
    const isValid = (): boolean => document.querySelector('form')!.checkValidity();
    const screen = await renderAgainIn(design, form(monday), british);
    expect(isValid()).toBe(true);
    await screen.rerender(form([...monday, { start: '2026-03-30T09:30', taken: true }], true));
    expect(isValid()).toBe(false);
    expect(message()).toBe('The time that you chose is no longer free');
    // Left out after that, it is still taken.
    await screen.rerender(form(at('2026-03-30', '09:00')));
    expect(isValid()).toBe(false);
    await screen.rerender(form(monday));
    expect(isValid()).toBe(true);
  });

  test('keeps the chosen one in words when the list goes to another month', async () => {
    const onMonthChange = vi.fn();
    const form = (list: readonly Slot[]): React.ReactElement => (
      <form>
        <SlotPicker
          aria-label="Boarding"
          name="slot"
          slots={list}
          now={now}
          defaultValue="2026-03-30T09:30"
          onMonthChange={onMonthChange}
        />
      </form>
    );
    const screen = await renderAgainIn(design, form(monday), british);
    expect(slots('slot-picker-chosen')).toHaveLength(0);
    await screen.getByRole('button', { name: 'Next: April 2026' }).click();
    expect(onMonthChange.mock.calls).toEqual([['2026-04']]);
    await screen.rerender(form(at('2026-04-02', '14:00', '15:00')));
    expect(message()).toBe('');
    expect(slot('slot-picker-chosen').textContent).toMatch(/Monday,? 30 March 2026.*09:30/);
    expect(part('field-label')).toMatch(/2 April/);
    expect(times()).toEqual(['14:00', '15:00']);
    expect(document.querySelector('form')!.checkValidity()).toBe(true);
    expect(new FormData(document.querySelector('form')!).get('slot')).toBe('2026-03-30T09:30');
    await screen.getByText('15:00').click();
    await expect.poll(() => slots('slot-picker-chosen')).toHaveLength(0);
  });

  test('goes to the day of a slot that the app chooses', async () => {
    const picker = (value: string): React.ReactElement => (
      <SlotPicker aria-label="Boarding" slots={all} now={now} value={value} />
    );
    const screen = await renderAgainIn(design, picker('2026-03-30T09:30'), british);
    await screen.rerender(picker('2026-04-02T14:00'));
    await expect.element(screen.getByRole('radio', { name: '14:00' })).toBeChecked();
    expect(part('field-label')).toMatch(/2 April/);
  });

  test('a slot over the night that the clocks go back says both offsets, and one that cannot be is wrong', async () => {
    const screen = await renderAgainIn(
      design,
      <SlotPicker aria-label="Call" slots={[{ start: '2026-10-25T00:45:00Z' }]} duration={30} now={now} />,
      british,
    );
    expect(times()).toEqual(['02:45 GMT+2 – 02:15 GMT+1']);
    await screen.rerender(
      <SlotPicker key="wrong" aria-label="Call" slots={monday} now={now} value="2026-02-31T09:00" />,
    );
    expect(message()).toBe('This date does not exist');
  });
});
