import { Button, DesignProvider, Field, Form } from '@helico-tech/ui';
import { DateField } from '@helico-tech/ui/date';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pasteText } from '../support/paste';
import { hydrate, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const now = '2026-03-29T09:41';
const british = { locale: 'en-GB', timeZone: 'Europe/Amsterdam' };
const parts = (): HTMLInputElement[] => slots('date-field-part') as HTMLInputElement[];
const shown = (): string =>
  parts()
    .map(({ value }) => value || '_')
    .join(' ');
const place = (): number => parts().indexOf(document.activeElement as HTMLInputElement);
const message = (): string => slots('date-field-message')[0]?.textContent ?? '';
const sent = (name: string): unknown => new FormData(document.querySelector('form')!).get(name);

describe.each(designs)('DateField in $id', (design) => {
  test('goes on to the next part by itself, in the order of the language', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Field label="Departure" description="Not on Sunday.">
          <DateField now={now} onValueChange={onValueChange} />
        </Field>
        <Button>Next</Button>
      </>,
      british,
    );
    const group = screen.getByRole('group', { name: 'Departure' });
    await expect.element(group).toHaveAccessibleDescription('Not on Sunday.');
    expect(parts().map(({ placeholder }) => placeholder)).toEqual(['dd', 'mm', 'yyyy']);
    expect(parts().map((part) => part.getAttribute('aria-label'))).toEqual(['day', 'month', 'year']);
    await pressTab();
    await userEvent.keyboard('4122026');
    expect(shown()).toBe('04 12 2026');
    expect(onValueChange.mock.calls).toEqual([['2026-12-04']]);
    expect(place()).toBe(2);
    expect(parts()[1]!.getAttribute('aria-valuetext')).toBe('December');
    // The year is marked, so what people type now is a new one.
    await userEvent.keyboard('2027');
    expect(onValueChange).toHaveBeenLastCalledWith('2027-12-04');
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  test('a click on the label and a press beside the text give the focus to the first empty part', async () => {
    const screen = await renderIn(
      design,
      <Field label="Departure">
        <DateField now={now} />
      </Field>,
      british,
    );
    await screen.getByText('Departure').click();
    expect(place()).toBe(0);
    await userEvent.keyboard('29/');
    expect(place()).toBe(1);
    (document.activeElement as HTMLElement).blur();
    const frame = slot('field-frame');
    await userEvent.click(frame, { position: { x: frame.clientWidth - 4, y: frame.clientHeight / 2 } });
    expect(place()).toBe(1);
  });

  test('arrows change a part and go to the next one, and Backspace goes back', async () => {
    await renderIn(design, <DateField aria-label="Day" now={now} defaultValue="2026-01-31" />, british);
    parts()[0]!.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(shown()).toBe('01 01 2026');
    await userEvent.keyboard('{End}{PageDown}{Home}{ArrowDown}');
    expect(shown()).toBe('31 01 2026');
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{ArrowRight}{PageUp}');
    expect(shown()).toBe('31 12 2031');
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
    expect(shown()).toBe('31 _ _');
    expect(place()).toBe(0);
    // An empty part starts from the clock.
    await userEvent.keyboard('{ArrowRight}{ArrowUp}{ArrowUp}');
    expect(shown()).toBe('31 04 _');
  });

  test('a date that cannot be stays, says so and does not go out', async () => {
    const onFormSubmit = vi.fn();
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Day" name="day">
          <DateField now={now} defaultValue="2026-01-31" onValueChange={onValueChange} />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
      british,
    );
    parts()[1]!.focus();
    await userEvent.keyboard('2');
    expect(shown()).toBe('31 02 2026');
    expect(message()).toBe('This date does not exist');
    expect(onValueChange.mock.calls).toEqual([[null]]);
    await expect.element(screen.getByRole('spinbutton', { name: 'day' })).toBeInvalid();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(shown()).toBe('31 02 2026');
    await expect.poll(() => slot('field-error').textContent).toBe('This date does not exist');
    parts()[0]!.focus();
    await userEvent.keyboard('28{Enter}');
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ day: '2026-02-28' }]]);
    expect(message()).toBe('');
  });

  test('an unfinished date says so when people leave it, and Enter takes what is typed', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Day" name="day" required>
          <DateField now={now} />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
      british,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(place).toBe(0);
    await userEvent.keyboard('3');
    expect(message()).toBe('');
    await pressTab();
    expect(shown()).toBe('03 _ _');
    await userEvent.keyboard('4');
    await pressTab();
    expect(message()).toBe('Fill in every part');
    parts()[2]!.focus();
    await userEvent.keyboard('26{Enter}');
    expect(shown()).toBe('03 04 2026');
    await expect.poll(() => onFormSubmit.mock.calls).toEqual([[{ day: '2026-04-03' }]]);
  });

  test('keeps to its limits with words, and the value stays what people typed', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <DateField
        aria-label="Day"
        now={now}
        min="2026-03-10"
        max="2026"
        disabledDates={['2026-12-25']}
        onValueChange={onValueChange}
      />,
      british,
    );
    parts()[0]!.focus();
    await userEvent.keyboard('01032026');
    expect(message()).toBe('Choose 10 Mar 2026 or later');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-03-01');
    await userEvent.keyboard('2027');
    expect(message()).toBe('Choose 2026 or earlier');
    parts()[0]!.focus();
    await userEvent.keyboard('25122026');
    expect(message()).toBe('This one is not possible');
  });

  test.each([
    ['2026-03-29', '2026-03-29'],
    ['29 March 2026', '2026-03-29'],
    ['29-3-26', '2026-03-29'],
    ['tomorrow', '2026-03-30'],
  ])('a paste of %j fills all of it', async (text, value) => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <DateField
        aria-label="Day"
        now={now}
        parse={(words) => (words === 'tomorrow' ? '2026-03-30' : null)}
        onValueChange={onValueChange}
      />,
      british,
    );
    parts()[1]!.focus();
    pasteText(text);
    await expect.poll(() => onValueChange.mock.calls).toEqual([[value]]);
  });

  test('a paste of something else changes nothing and says so, and a copy has all of it', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <DateField aria-label="Day" now={now} defaultValue="2026-03-29" onValueChange={onValueChange} />,
      british,
    );
    parts()[0]!.focus();
    pasteText('call me');
    await expect.poll(message).toBe('“call me” is not a date or a time');
    expect(shown()).toBe('29 03 2026');
    expect(onValueChange).not.toHaveBeenCalled();
    const clipboardData = new DataTransfer();
    parts()[0]!.dispatchEvent(new ClipboardEvent('copy', { clipboardData, bubbles: true, cancelable: true }));
    expect(clipboardData.getData('text/plain')).toBe('29/03/2026');
    pasteText('30');
    await expect.poll(() => onValueChange.mock.calls).toEqual([['2026-03-30']]);
    expect(message()).toBe('');
  });

  test('with a time it knows the clock of 12 hours and the hour that never comes', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <DateField aria-label="Call" granularity="minute" now={now} onValueChange={onValueChange} />,
      { ...british, locale: 'en-US' },
    );
    parts()[0]!.focus();
    await userEvent.keyboard('3292026230a');
    expect(shown()).toBe('03 29 2026 2 30 AM');
    expect(message()).toBe('This time does not exist: the clocks go forward over it');
    await userEvent.keyboard('p');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-03-29T14:30');
    expect(message()).toBe('');
    await userEvent.keyboard('{ArrowUp}');
    expect(parts()[5]!.value).toBe('AM');
  });

  test.each([
    ['month', '082026', '2026-08'],
    ['quarter', '32026', '2026-Q3'],
    ['year', '2026', '2026'],
  ] as const)('takes a %s', async (granularity, keys, value) => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <DateField aria-label="Period" granularity={granularity} now={now} onValueChange={onValueChange} />,
      british,
    );
    parts()[0]!.focus();
    await userEvent.keyboard(keys);
    expect(onValueChange.mock.calls).toEqual([[value]]);
  });

  test('follows the app, also when it refuses a value or an empty one', async () => {
    const onValueChange = vi.fn();
    const field = (value: string | null): React.ReactElement => (
      <>
        <DateField aria-label="Day" now={now} value={value} onValueChange={onValueChange} />
        <Button>Next</Button>
      </>
    );
    const screen = await renderAgainIn(design, field('2026-03-29'), british);
    parts()[0]!.focus();
    await userEvent.keyboard('{Backspace}');
    // The app keeps its value, and people can still go on.
    expect(shown()).toBe('_ 03 2026');
    await userEvent.keyboard('30');
    expect(onValueChange.mock.calls).toEqual([[null], ['2026-03-30']]);
    await screen.getByRole('button', { name: 'Next' }).click();
    expect(shown()).toBe('29 03 2026');
    await screen.rerender(field('2027-01-02'));
    await expect.poll(shown).toBe('02 01 2027');
    await screen.rerender(field(null));
    await expect.poll(shown).toBe('_ _ _');
  });

  test('a reset gives the first value back, and a field that is off or only to read does not change', async () => {
    const screen = await renderIn(
      design,
      <form>
        <DateField aria-label="One" name="one" now={now} defaultValue="2026-03-29" />
        <DateField aria-label="Two" name="two" now={now} defaultValue="2026-03-28" readOnly />
        <DateField aria-label="Three" name="three" now={now} defaultValue="2026-03-27" disabled />
        <Button type="reset">Again</Button>
      </form>,
      british,
    );
    parts()[0]!.focus();
    await userEvent.keyboard('31022026');
    expect(sent('one')).toBe('');
    parts()[3]!.focus();
    await userEvent.keyboard('1{ArrowUp}{Backspace}');
    pasteText('2026-01-01');
    await settle();
    expect(sent('two')).toBe('2026-03-28');
    expect(sent('three')).toBeNull();
    expect(parts()[6]!.disabled).toBe(true);
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(() => sent('one')).toBe('2026-03-29');
    expect(shown()).toMatch(/^29 03 2026/);
    expect(message()).toBe('');
  });

  test('a language from right to left reads its numbers as it writes them', async () => {
    const onValueChange = vi.fn();
    await renderIn(
      design,
      <DateField aria-label="يوم" granularity="minute" now={now} onValueChange={onValueChange} />,
      {
        locale: 'ar-EG',
        direction: 'rtl',
        timeZone: 'UTC',
      },
    );
    const at = (index: number): number => parts()[index]!.getBoundingClientRect().left;
    expect(at(0)).toBeGreaterThan(at(1));
    // But 9:41 is read from left to right.
    expect(at(3)).toBeLessThan(at(4));
    parts()[0]!.focus();
    await userEvent.keyboard('٢٩');
    expect(place()).toBe(1);
    await userEvent.keyboard('32026941{ArrowUp}');
    expect(parts()[0]!.value).toBe('٢٩');
    expect(onValueChange).toHaveBeenLastCalledWith('2026-03-29T09:41');
    parts()[1]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(place()).toBe(0);
  });

  test('an input method writes its digits first and its sign at the end', async () => {
    await renderIn(design, <DateField aria-label="日" granularity="minute" now={now} />, { locale: 'ko-KR' });
    const period = parts().find(({ dataset }) => dataset['part'] === 'period')!;
    period.focus();
    const write = (text: string): void => {
      // Past React, as a browser does.
      Reflect.set(HTMLInputElement.prototype, 'value', text, period);
      period.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    };
    period.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    write('오');
    write('오후');
    expect(period.getAttribute('aria-valuenow')).toBeNull();
    period.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await expect.poll(() => period.getAttribute('aria-valuetext')).toBe('오후');
  });

  test('fits on a phone, and a server draws it without a clock', async () => {
    await page.viewport(320, 600);
    const tree = (
      <DesignProvider design={design} {...british}>
        <DateField aria-label="Call" granularity="minute" defaultValue="2026-03-29T09:41" />
      </DesignProvider>
    );
    const html = renderToString(tree);
    expect(html).toContain('value="2026"');
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = html;
    const root = await hydrate(container, tree);
    onTestFinished(() => {
      root.unmount();
      container.remove();
    });
    expect(shown()).toBe('29 03 2026 09 41');
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    expect(slot('field-frame').getBoundingClientRect().right).toBeLessThanOrEqual(320);
  });
});
