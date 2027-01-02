import { DesignProvider } from '@helico-tech/ui';
import { type TimeRange, TimeRangePicker } from '@helico-tech/ui/date';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

const now = '2026-03-29T09:41';
const british = { locale: 'en-GB', timeZone: 'Europe/Amsterdam' };
const parts = (): HTMLInputElement[] => slots('date-field-part') as HTMLInputElement[];
const message = (): string => slots('date-field-message')[0]?.textContent ?? '';
const isOpen = (): boolean =>
  document.querySelector(':is([data-slot="popover"], [data-slot="drawer"])[data-open]') !== null;

describe.each(designs)('TimeRangePicker in $id', (design) => {
  test('"Last 3 hours" stays that in the value', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <TimeRangePicker now={now} onValueChange={onValueChange} />, british);
    await screen.getByRole('button', { name: 'Last 1 hour' }).click();
    await screen.getByRole('button', { name: 'Last 3 hours' }).click();
    await expect.poll(isOpen).toBe(false);
    expect(onValueChange.mock.calls).toEqual([[{ last: 'PT3H' }]]);
    await expect.element(screen.getByRole('button', { name: 'Last 3 hours' })).toHaveFocus();
  });

  test('steps back and forward, not after now, and says where it is', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <TimeRangePicker
        now={now}
        defaultValue={{ last: 'PT3H' }}
        min="2026-03-29T01:00"
        onValueChange={onValueChange}
      />,
      british,
    );
    const later = screen.getByRole('button', { name: 'Later' });
    const earlier = screen.getByRole('button', { name: 'Earlier' });
    await expect.element(later).toBeDisabled();
    await earlier.click();
    expect(onValueChange).toHaveBeenLastCalledWith({ from: '2026-03-29T03:41', to: '2026-03-29T06:41' });
    expect(slot('time-range-picker').querySelector('output')!.textContent).toMatch(/29 Mar.*03:41.*06:41/);
    await earlier.click();
    await expect.element(earlier).toBeDisabled();
    await expect.element(earlier).toHaveFocus();
    await later.click();
    await later.click();
    expect(onValueChange).toHaveBeenLastCalledWith({ from: '2026-03-29T06:41', to: '2026-03-29T09:41' });
    await expect.element(later).toBeDisabled();
  });

  test('live goes off in the past, and comes back with the same length', async () => {
    const seen = vi.fn();
    function Page(): React.ReactElement {
      const [live, setLive] = React.useState(true);
      const [range, setRange] = React.useState<TimeRange>({ last: 'PT1H' });
      seen(live, range);
      return <TimeRangePicker now={now} live={live} onLiveChange={setLive} value={range} onValueChange={setRange} />;
    }
    const screen = await renderIn(design, <Page />, british);
    const button = screen.getByRole('button', { name: 'Live' });
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    await screen.getByRole('button', { name: 'Earlier' }).click();
    await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    expect(seen).toHaveBeenLastCalledWith(false, { from: '2026-03-29T07:41', to: '2026-03-29T08:41' });
    await button.click();
    expect(seen).toHaveBeenLastCalledWith(true, { last: 'PT1H' });
  });

  test('takes a period of its own with days and times, and says what is wrong with it', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <TimeRangePicker now={now} limit="P7D" onValueChange={onValueChange} />,
      british,
    );
    await screen.getByRole('button', { name: 'Last 1 hour' }).click();
    expect(parts().map(({ value }) => value)).toEqual(['29', '03', '2026', '08', '41', '29', '03', '2026', '09', '41']);
    expect(slot('time-range-picker-zone').textContent).toBe('Times in Central European Summer Time (Amsterdam)');
    parts()[0]!.focus();
    await userEvent.keyboard('1{Enter}');
    expect(message()).toBe('Choose at most 7 days');
    expect(onValueChange).not.toHaveBeenCalled();
    parts()[0]!.focus();
    await userEvent.keyboard('30{Enter}');
    expect(message()).toBe('The end is before the start');
    parts()[0]!.focus();
    await userEvent.keyboard('28');
    expect(message()).toBe('');
    await screen.getByRole('button', { name: 'Apply' }).click();
    await expect.poll(isOpen).toBe(false);
    expect(onValueChange.mock.calls).toEqual([[{ from: '2026-03-28T08:41', to: '2026-03-29T09:41' }]]);
  });

  test('days of the calendar are whole days', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <TimeRangePicker now={now} onValueChange={onValueChange} />, british);
    await screen.getByRole('button', { name: 'Last 1 hour' }).click();
    const day = (text: string): HTMLElement => slots('calendar-day').find(({ textContent }) => textContent === text)!;
    await userEvent.click(day('20'));
    await userEvent.click(day('18'));
    await screen.getByRole('button', { name: 'Apply' }).click();
    expect(onValueChange.mock.calls).toEqual([[{ from: '2026-03-18T00:00', to: '2026-03-20T23:59' }]]);
  });

  test('follows the app, has names of the app, and is off as a whole', async () => {
    const picker = (value: TimeRange, disabled = false): React.ReactElement => (
      <TimeRangePicker
        now={now}
        label="Period of the page"
        value={value}
        disabled={disabled}
        presets={[{ label: 'Since the last shift', value: { last: 'PT8H' } }]}
      />
    );
    const screen = await renderAgainIn(design, picker({ last: 'PT8H' }), british);
    await expect.element(screen.getByRole('group', { name: 'Period of the page' })).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Since the last shift' })).toBeVisible();
    await screen.rerender(picker({ from: '2025-03-01T00:00', to: '2025-03-02T00:00' }, true));
    await expect.element(screen.getByRole('button', { name: /2025/ })).toBeDisabled();
    await expect.element(screen.getByRole('button', { name: 'Earlier' })).toBeDisabled();
  });

  test('fits on a phone, and a server draws it without a clock', async () => {
    await page.viewport(320, 700);
    const html = renderToString(
      <DesignProvider design={design} {...british}>
        <TimeRangePicker />
      </DesignProvider>,
    );
    expect(html).toContain('Last 1 hour');
    const screen = await renderIn(
      design,
      <TimeRangePicker now={now} defaultLive defaultValue={{ from: '2025-12-01T00:00', to: '2026-01-02T00:00' }} />,
      british,
    );
    expect(slot('time-range-picker').getBoundingClientRect().right).toBeLessThanOrEqual(320);
    await screen.getByRole('button', { name: /2025/ }).click();
    await expect.element(screen.getByRole('dialog', { name: 'Choose a period' })).toBeVisible();
  });
});
