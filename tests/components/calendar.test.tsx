import { Button, DesignProvider, Field, Form } from '@helico-tech/ui';
import { Calendar, type DateRange } from '@helico-tech/ui/date';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { hydrate, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const now = '2026-03-29T09:41';
const english = { locale: 'en-GB' };
/** Browsers do not agree about the comma after the weekday. */
const nameOf = (element: Element): string => element.getAttribute('aria-label')!.replace(/^(\w+day),/, '$1');
const day = (name: string): HTMLElement => {
  const found = slots('calendar-day').find((one) => nameOf(one).startsWith(name));
  if (!found) throw new Error(`No day "${name}"`);
  return found;
};
const focused = (): string => nameOf(document.activeElement!);
const chosen = (): string[] =>
  slots('calendar-cell')
    .filter((cell) => cell.getAttribute('aria-selected') === 'true')
    .map((cell) => cell.textContent);
const title = (): string => slots('calendar-grid')[0]!.getAttribute('aria-label') ?? '';
const sent = (name: string): unknown => new FormData(document.querySelector('form')!).get(name);

describe.each(designs)('Calendar in $id', (design) => {
  test('keeps its submitted input inside its own box', async () => {
    await renderIn(design, <Calendar aria-label="Departure" name="day" now={now} />, english);
    const input = document.querySelector<HTMLInputElement>('input[name="day"]')!;
    expect(input.offsetParent).toBe(slot('calendar'));
  });

  test('shows the month of today, starts the week as the language does and chooses a day', async () => {
    const onValueChange = vi.fn();
    const screen = await renderAgainIn(
      design,
      <Calendar aria-label="Departure" now={now} onValueChange={onValueChange} />,
      english,
    );
    await expect.element(screen.getByRole('group', { name: 'Departure' })).toBeVisible();
    await expect.element(screen.getByRole('grid', { name: 'March 2026' })).toBeVisible();
    expect(slots('calendar-weekday')[0]!.getAttribute('aria-label')).toBe('Monday');
    expect(day('Sunday 29 March 2026').getAttribute('aria-current')).toBe('date');
    const { width, height } = day('Tuesday 3 March').getBoundingClientRect();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    await userEvent.click(day('Tuesday 3 March'));
    expect(onValueChange.mock.calls).toEqual([['2026-03-03']]);
    expect(chosen()).toEqual(['3']);
    await screen.rerender(<Calendar aria-label="Departure" now={now} weekStartsOn={6} weekNumbers />);
    await expect.poll(() => slots('calendar-weekday')[0]!.getAttribute('aria-label')).toBe('Saturday');
    expect(slots('calendar-week').length).toBeGreaterThan(5);
  });

  test('is one stop, and the arrow keys go through days and months', async () => {
    const onMonthChange = vi.fn();
    await renderIn(
      design,
      <>
        <Calendar aria-label="Day" now={now} defaultValue="2026-03-10" onMonthChange={onMonthChange} />
        <Button>After</Button>
      </>,
      english,
    );
    day('Tuesday 10 March').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(focused()).toMatch(/^Wednesday 18 March/);
    await userEvent.keyboard('{Home}');
    expect(focused()).toMatch(/^Monday 16 March/);
    await userEvent.keyboard('{End}');
    expect(focused()).toMatch(/^Sunday 22 March/);
    await userEvent.keyboard('{PageDown}');
    expect(focused()).toMatch(/^Wednesday 22 April/);
    expect(title()).toBe('April 2026');
    expect(document.querySelector('[data-slot="calendar"] output')!.textContent).toBe('April 2026');
    await userEvent.keyboard('{Shift>}{PageUp}{/Shift}');
    expect(focused()).toMatch(/22 April 2025/);
    await userEvent.keyboard('{PageUp}{PageUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(focused()).toMatch(/25 January 2025/);
    expect(onMonthChange.mock.calls.flat()).toEqual(['2026-04', '2025-04', '2025-03', '2025-02', '2025-01']);
    await userEvent.keyboard('{Enter}');
    expect(chosen()).toEqual(['25']);
    await pressTab();
    expect(document.activeElement!.textContent).toBe('After');
  });

  test('goes the other way from right to left, and into the last day of a shorter month', async () => {
    await renderIn(design, <Calendar aria-label="Day" now={now} defaultValue="2026-01-31" />, {
      ...english,
      direction: 'rtl',
    });
    day('Saturday 31 January').focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toMatch(/1 February/);
    await userEvent.keyboard('{ArrowRight}{PageDown}');
    expect(focused()).toMatch(/28 February/);
  });

  test('keeps what is off out, and the focus can still go there', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Calendar
        aria-label="Day"
        now={now}
        min="2026-03-02"
        max="2026-04"
        disabled={['2026-03-10']}
        defaultValue="2026-03-09"
        onValueChange={onValueChange}
      />,
      english,
    );
    day('Monday 9 March').focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(focused()).toMatch(/10 March/);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{PageUp}');
    expect(focused()).toMatch(/^Monday 2 March/);
    const back = screen.getByRole('button', { name: 'Previous: February 2026' });
    await expect.element(back).toBeDisabled();
    const next = screen.getByRole('button', { name: 'Next: April 2026' });
    await next.click();
    expect(title()).toBe('April 2026');
    // At the end the button is off, and keeps the focus.
    const end = screen.getByRole('button', { name: 'Next: May 2026' });
    await expect.element(end).toBeDisabled();
    await expect.element(end).toHaveFocus();
  });

  test('chooses several days, and takes one out again', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <Calendar aria-label="Days" mode="multiple" now={now} onValueChange={onValueChange} />,
      english,
    );
    await userEvent.click(day('Friday 20'));
    await userEvent.click(day('Monday 2 '));
    await userEvent.click(day('Friday 20'));
    expect(onValueChange.mock.calls.flat()).toEqual([['2026-03-20'], ['2026-03-02', '2026-03-20'], ['2026-03-02']]);
  });

  test('a range that starts at its end is turned around, and Escape forgets the first press', async () => {
    const onValueChange = vi.fn();
    const onKey = vi.fn();
    await renderIn(
      design,
      <div role="presentation" onKeyDown={onKey}>
        <Calendar aria-label="Stay" mode="range" now={now} onValueChange={onValueChange} />
      </div>,
      english,
    );
    await userEvent.click(day('Friday 20'));
    await userEvent.hover(day('Wednesday 18'));
    expect(slots('calendar-cell').flatMap((cell) => cell.dataset['range'] ?? [])).toEqual(['start', 'middle', 'end']);
    expect(chosen()).toEqual(['20']);
    await userEvent.keyboard('{Escape}');
    expect(chosen()).toEqual([]);
    expect(onKey).not.toHaveBeenCalled();
    await userEvent.click(day('Friday 20'));
    await userEvent.click(day('Wednesday 18'));
    expect(onValueChange.mock.calls).toEqual([[{ from: '2026-03-18', to: '2026-03-20' } satisfies DateRange]]);
    expect(chosen()).toEqual(['18', '19', '20']);
    expect(nameOf(day('Wednesday 18'))).toBe('Wednesday 18 March 2026, first day');
  });

  test('its title goes to the months and the years, and back with the focus on a day', async () => {
    const onKey = vi.fn();
    const screen = await renderIn(
      design,
      <div role="presentation" onKeyDown={(event) => event.key === 'Escape' && onKey()}>
        <Calendar aria-label="Birthday" now={now} />
      </div>,
      english,
    );
    await screen.getByRole('button', { name: 'March 2026, show a longer period' }).click();
    expect(title()).toBe('2026');
    await screen.getByRole('button', { name: '2026, show a longer period' }).click();
    expect(title()).toBe('2016 – 2027');
    await userEvent.click(day('2019'));
    expect(title()).toBe('2019');
    expect(focused()).toMatch(/2019$/);
    await userEvent.click(day('August 2019'));
    expect(title()).toBe('August 2019');
    expect(focused()).toBe('Thursday 1 August 2019');
    await screen.getByRole('button', { name: 'August 2019, show a longer period' }).click();
    await userEvent.keyboard('{Escape}');
    expect(title()).toBe('August 2019');
    expect(onKey).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onKey).toHaveBeenCalledOnce();
  });

  test.each([
    ['month', 'June 2026', '2026-06'],
    ['quarter', 'Q3 2026', '2026-Q3'],
    ['year', '2020', '2020'],
  ] as const)('chooses a %s', async (granularity, name, value) => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <Calendar aria-label="Period" granularity={granularity} now={now} onValueChange={onValueChange} />,
      english,
    );
    await userEvent.click(day(name));
    expect(onValueChange.mock.calls).toEqual([[value]]);
  });

  test('says its marks, shows two months and follows a value of the app', async () => {
    const calendar = (value: string | null): React.ReactElement => (
      <Calendar
        aria-label="Day"
        now={now}
        months={2}
        value={value}
        marks={[
          { value: '2026-03-12', label: '2 crossings' },
          { value: 'constructor', label: 'nothing' },
        ]}
      />
    );
    const screen = await renderAgainIn(design, calendar(null), english);
    expect(nameOf(day('Thursday 12 March'))).toBe('Thursday 12 March 2026, 2 crossings');
    expect(slots('calendar-mark')).toHaveLength(1);
    expect(slots('calendar-grid').map((grid) => grid.getAttribute('aria-label'))).toEqual(['March 2026', 'April 2026']);
    await screen.getByRole('button', { name: 'Next: April 2026' }).click();
    expect(title()).toBe('April 2026');
    await screen.rerender(calendar('2027-02-03'));
    await expect.poll(title).toBe('February 2027');
    // The app holds the value: a press that it refuses changes nothing.
    await userEvent.click(day('Friday 5 February'));
    expect(chosen()).toEqual(['3']);
  });

  test('goes along with a form, stops one without it and comes back with a reset', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Day" name="day" required>
          <Calendar now={now} />
        </Field>
        <Calendar
          aria-label="Stay"
          mode="range"
          name="stay"
          now={now}
          defaultValue={{ from: '2026-03-02', to: '2026-03-04' }}
        />
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
      english,
    );
    await expect.element(screen.getByRole('group', { name: 'Day' })).toBeVisible();
    await screen.getByRole('button', { name: 'Send' }).click();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await expect.poll(focused).toMatch(/29 March/);
    await userEvent.keyboard('{Enter}');
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ day: '2026-03-29' }]]);
    expect(sent('stay')).toBe('2026-03-02/2026-03-04');
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(() => sent('day')).toBe('');
  });

  test('is off as a whole, and in the HTML of a server has no day of a clock', async () => {
    const onValueChange = vi.fn();
    const tree = (
      <DesignProvider design={design} {...english}>
        <Calendar aria-label="Day" disabled defaultValue="2026-03-10" onValueChange={onValueChange} />
        <Calendar aria-label="Free" />
      </DesignProvider>
    );
    const html = renderToString(tree);
    expect(html).toContain('March 2026');
    expect(html).not.toContain('aria-current');
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = html;
    const root = await hydrate(container, tree);
    onTestFinished(() => {
      root.unmount();
      container.remove();
    });
    await expect.poll(() => container.querySelectorAll('[aria-current="date"]').length).toBeGreaterThan(0);
    day('Thursday 12 March').click();
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('keeps the focus on a day when its month comes late, or when the clock goes to the next one', async () => {
    const calendar = (month: string): React.ReactElement => (
      <Calendar key="late" aria-label="Departure" now={now} month={month} defaultValue="2026-03-31" />
    );
    const screen = await renderAgainIn(design, calendar('2026-03'), english);
    day('Tuesday 31 March').focus();
    await userEvent.keyboard('{ArrowRight}');
    // The app has not answered yet.
    expect(focused()).toBe('Tuesday 31 March 2026');
    await screen.rerender(calendar('2026-04'));
    await expect.poll(focused).toBe('Wednesday 1 April 2026');

    const clock = (time: string): React.ReactElement => <Calendar key="clock" aria-label="Departure" now={time} />;
    await screen.rerender(clock('2026-03-31T23:59'));
    day('Tuesday 31 March').focus();
    await screen.rerender(clock('2026-04-01T00:00'));
    await expect.poll(focused).toMatch(/^Wednesday 1 April 2026/);
  });

  test('a month that comes late does not take the focus from somewhere else', async () => {
    const page = (month: string): React.ReactElement => (
      <>
        <Calendar aria-label="Departure" now={now} month={month} defaultValue="2026-03-31" />
        <input aria-label="Name" />
      </>
    );
    const screen = await renderAgainIn(design, page('2026-03'), english);
    day('Tuesday 31 March').focus();
    await userEvent.keyboard('{ArrowRight}');
    (screen.getByRole('textbox', { name: 'Name' }).element() as HTMLElement).focus();
    await screen.rerender(page('2026-04'));
    await settle();
    await expect.element(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  test('forgets the start of a range that people cannot choose any more', async () => {
    const onValueChange = vi.fn();
    const calendar = (min?: string): React.ReactElement => (
      <Calendar mode="range" aria-label="Stay" now={now} min={min} onValueChange={onValueChange} />
    );
    const screen = await renderAgainIn(design, calendar(), english);
    await userEvent.click(day('Sunday 29 March'));
    await screen.rerender(calendar('2026-03-30'));
    await userEvent.click(day('Tuesday 31 March'));
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(day('Monday 30 March'));
    expect(onValueChange.mock.calls).toEqual([[{ from: '2026-03-30', to: '2026-03-31' }]]);
  });

  test('opens in the nearest month that has days to choose', async () => {
    await renderIn(
      design,
      <Calendar aria-label="Departure" now={now} value="2026-01-15" min="2026-03-01" max="2026-04-30" />,
      english,
    );
    expect(title()).toBe('March 2026');
    expect(
      document.querySelector('[data-slot="calendar-day"][tabindex="0"]')!.getAttribute('aria-disabled'),
    ).toBeNull();
  });

  test('a day that cannot be is wrong, and does not go out', async () => {
    await renderIn(
      design,
      <form>
        <Calendar aria-label="Departure" name="day" now={now} value="2026-02-31" />
      </form>,
      english,
    );
    expect(slot('field-message').textContent).toBe('This date does not exist');
    expect(document.querySelector('form')!.checkValidity()).toBe(false);
    expect(sent('day')).toBe('');
  });
});
