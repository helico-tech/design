import { Button, Dialog, Field, Form, FormSection, TextField } from '@helico-tech/ui';
import { DateRangePicker } from '@helico-tech/ui/date';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settle, slots } from '../support/render';

const now = '2026-03-29T09:41';
const british = { locale: 'en-GB', timeZone: 'Europe/Amsterdam' };
const parts = (): HTMLInputElement[] => slots('date-field-part') as HTMLInputElement[];
const shown = (): string =>
  parts()
    .map(({ value }) => value || '_')
    .join(' ');
const place = (): number => parts().indexOf(document.activeElement as HTMLInputElement);
const message = (): string => slots('field-message')[0]?.textContent ?? '';
const day = (text: string): HTMLElement => slots('calendar-day').find(({ textContent }) => textContent === text)!;
const isOpen = (): boolean =>
  document.querySelector(':is([data-slot="popover"], [data-slot="drawer"])[data-open]') !== null;

describe.each(designs)('DateRangePicker in $id', (design) => {
  test('shows an error from its Field on the joined frame', async () => {
    const screen = await renderIn(
      design,
      <Field label="Stay" error="Choose a different stay.">
        <DateRangePicker defaultValue={{ from: '2026-03-29', to: '2026-04-05' }} now={now} />
      </Field>,
      british,
    );
    await expect.element(screen.getByText('Choose a different stay.')).toBeVisible();
    expect(slots('field-frame')[0]!.hasAttribute('data-invalid')).toBe(true);
  });

  test('shows both days in a dialog on a phone', async () => {
    await page.viewport(390, 844);
    await renderIn(
      design,
      <Dialog title="Filters" defaultOpen>
        <FormSection title="Show files">
          <Field label="Changed between">
            <DateRangePicker now={now} defaultValue={{ from: '2026-12-29', to: '2026-12-30' }} />
          </Field>
        </FormSection>
      </Dialog>,
      british,
    );
    await settle();
    const frame = slots('field-frame')[0]!.getBoundingClientRect();
    const year = parts()[5]!.getBoundingClientRect();
    expect(year.right).toBeLessThanOrEqual(frame.right);
    const fields = slots('date-range-picker-fields')[0]!;
    expect(fields.scrollWidth).toBeLessThanOrEqual(fields.clientWidth);
    await page.viewport(900, 680);
  });

  test('is as high as other fields in each size as long as both days are beside each other', async () => {
    await renderIn(
      design,
      (['xs', 'sm', 'md', 'lg'] as const).map((size) => (
        <div key={size}>
          <TextField size={size} aria-label="Name" defaultValue="Name" />
          <DateRangePicker
            size={size}
            aria-label="Stay"
            now={now}
            defaultValue={{ from: '2026-12-29', to: '2026-12-30' }}
          />
        </div>
      )),
      british,
    );
    const heights = slots('field-frame').map(({ offsetHeight }) => offsetHeight);
    expect(heights.filter((_, index) => index % 2 === 1)).toEqual(heights.filter((_, index) => index % 2 === 0));
  });

  test('goes from the first day to the last one while people type', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Stay">
        <DateRangePicker now={now} onValueChange={onValueChange} />
      </Field>,
      british,
    );
    await expect.element(screen.getByRole('group', { name: 'Stay' })).toBeVisible();
    await expect.element(screen.getByRole('group', { name: 'To' })).toBeVisible();
    await screen.getByText('Stay').click();
    await userEvent.keyboard('2903202605042026');
    expect(shown()).toBe('29 03 2026 05 04 2026');
    expect(onValueChange.mock.calls).toEqual([[{ from: '2026-03-29', to: '2026-04-05' }]]);
    parts()[3]!.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(place()).toBe(2);
    await userEvent.keyboard('{ArrowRight}{Backspace}{Backspace}');
    expect(place()).toBe(2);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  test('says that the end is before the start, and that a day is missing, and does not go out then', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Stay" name="stay">
          <DateRangePicker now={now} defaultValue={{ from: '2026-03-29', to: '2026-04-05' }} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
      british,
    );
    parts()[4]!.focus();
    await userEvent.keyboard('2');
    expect(message()).toBe('The end is before the start');
    expect(shown()).toBe('29 03 2026 05 02 2026');
    await screen.getByRole('button', { name: 'Send' }).click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    parts()[5]!.focus();
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}');
    expect(shown()).toBe('29 03 2026 _ _ _');
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(message).toBe('Fill in every part');
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(shown).toBe('29 03 2026 05 04 2026');
    expect(message()).toBe('');
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ stay: '2026-03-29/2026-04-05' }]]);
  });

  test('one calendar chooses both, also from the end to the start, and has quick choices', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <DateRangePicker
        aria-label="Stay"
        now={now}
        presets={[
          { label: 'This week', value: () => ({ from: '2026-03-23', to: '2026-03-29' }) },
          { label: 'May', value: { from: '2026-05-01', to: '2026-05-31' } },
        ]}
        onValueChange={onValueChange}
      />,
      british,
    );
    const button = screen.getByRole('button', { name: 'Choose a period' });
    await button.click();
    expect(slots('calendar-grid')).toHaveLength(2);
    await userEvent.click(day('20'));
    expect(isOpen()).toBe(true);
    await userEvent.click(day('18'));
    await expect.poll(isOpen).toBe(false);
    expect(shown()).toBe('18 03 2026 20 03 2026');
    await button.click();
    await screen.getByRole('button', { name: 'This week' }).click();
    await expect.poll(isOpen).toBe(false);
    expect(onValueChange.mock.calls).toEqual([
      [{ from: '2026-03-18', to: '2026-03-20' }],
      [{ from: '2026-03-23', to: '2026-03-29' }],
    ]);
  });

  test('Escape forgets the first day before it closes', async () => {
    const screen = await renderIn(design, <DateRangePicker aria-label="Stay" now={now} />, british);
    await screen.getByRole('button', { name: 'Choose a period' }).click();
    await userEvent.click(day('20'));
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(isOpen()).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.poll(isOpen).toBe(false);
  });

  test('follows the app, also one that does not take an empty range', async () => {
    const onValueChange = vi.fn();
    const field = (from: string, to: string): React.ReactElement => (
      <DateRangePicker aria-label="Stay" now={now} value={{ from, to }} onValueChange={onValueChange} />
    );
    const screen = await renderAgainIn(design, field('2026-03-01', '2026-03-10'), british);
    parts()[3]!.focus();
    await userEvent.keyboard('{Backspace}12');
    expect(onValueChange.mock.calls).toEqual([[null], [{ from: '2026-03-01', to: '2026-03-12' }]]);
    await screen.rerender(field('2026-04-01', '2026-04-10'));
    await expect.poll(shown).toBe('01 04 2026 10 04 2026');
  });

  test('fits on a phone, with one month in a sheet', async () => {
    await page.viewport(320, 700);
    const screen = await renderIn(
      design,
      <DateRangePicker aria-label="Stay" now={now} defaultValue={{ from: '2026-03-01', to: '2026-03-10' }} />,
      british,
    );
    expect(document.querySelector('[data-slot="field-frame"]')!.getBoundingClientRect().right).toBeLessThanOrEqual(320);
    await screen.getByRole('button', { name: 'Choose a period' }).click();
    await expect.element(screen.getByRole('dialog', { name: 'Choose a period' })).toBeVisible();
    expect(slots('calendar-grid')).toHaveLength(1);
    expect(slots('calendar-grid')[0]!.getBoundingClientRect().right).toBeLessThanOrEqual(320);
  });

  test('a quick choice outside the limits is off and says why, and a range that cannot be does not go out', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form>
        <DateRangePicker
          aria-label="Stay"
          name="stay"
          now="2026-03-29T09:41"
          max="2026-03-29"
          value={{ from: '2026-02-31', to: '2026-03-02' }}
          onValueChange={onValueChange}
          presets={[
            { label: 'April', value: { from: '2026-04-01', to: '2026-04-30' } },
            { label: 'March', value: { from: '2026-03-01', to: '2026-03-29' } },
          ]}
        />
      </form>,
      { locale: 'en-GB' },
    );
    expect(document.querySelector('form')!.checkValidity()).toBe(false);
    expect(new FormData(document.querySelector('form')!).get('stay')).toBe('');
    await screen.getByRole('button', { name: 'Choose a period' }).click();
    const april = screen.getByRole('button', { name: 'April' });
    await expect.element(april).toBeDisabled();
    await expect.element(april).toHaveAccessibleDescription('Choose 29 Mar 2026 or earlier');
    (april.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'March', exact: true }).click();
    expect(onValueChange.mock.calls).toEqual([[{ from: '2026-03-01', to: '2026-03-29' }]]);
  });
});
