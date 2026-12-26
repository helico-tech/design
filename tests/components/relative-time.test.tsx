import { DesignProvider, RelativeTime } from '@helico-tech/ui';
import * as React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const now = Date.parse('2026-12-26T16:40:00+01:00');
const minute = 60_000;

afterEach(() => {
  vi.useRealTimers();
});

describe.each(designs)('RelativeTime in $id', (design) => {
  test.each([
    [0, 'now'],
    [-0.9, 'now'],
    [-35, '35 minutes ago'],
    [-119, '1 hour ago'],
    [150, 'in 2 hours'],
    [-1500, 'yesterday'],
    [-6.9 * 1440, '6 days ago'],
    [-7 * 1440, 'Dec 19, 2026'],
  ])('%d minutes away is "%s"', async (minutes, words) => {
    await renderIn(design, <RelativeTime date={now + minutes * minute} now={now} />, {
      locale: 'en-US',
      timeZone: 'Europe/Amsterdam',
    });
    expect(slot('relative-time').textContent).toBe(words);
    expect(slot('relative-time').getAttribute('datetime')).toBe(new Date(now + minutes * minute).toISOString());
  });

  test('writes the time in the zone and the language of the page', async () => {
    await renderIn(design, <RelativeTime date={now} mode="date" format={{ timeStyle: 'short' }} />, {
      locale: 'nl-NL',
      timeZone: 'Asia/Tokyo',
    });
    expect(slot('relative-time').textContent).toBe('00:40');
    expect(slot('relative-time').title).toContain('27 december 2026');
  });

  test('nothing, or a date that is none, is a dash', async () => {
    const screen = await renderAgainIn(design, <RelativeTime date={null} />);
    expect(slot('relative-time').textContent).toBe('–No value');
    await screen.rerender(<RelativeTime date="soon" />);
    expect(slot('relative-time').textContent).toBe('–No value');
  });

  test('says "yesterday" only for the day before this one', async () => {
    const hour = 60 * minute;
    // It is Saturday, 16:40 in Amsterdam.
    const cases = [
      [-39 * hour, 'yesterday'],
      [-42 * hour, '1 day ago'],
      [30 * hour, 'tomorrow'],
      [32 * hour, 'in 1 day'],
      [-24 * 2 * hour, '2 days ago'],
    ] as const;
    await renderIn(
      design,
      cases.map(([distance]) => <RelativeTime key={distance} date={now + distance} now={now} />),
      { locale: 'en-US', timeZone: 'Europe/Amsterdam' },
    );
    expect(slots('relative-time').map((time) => time.textContent)).toEqual(cases.map(([, words]) => words));
  });

  test('its own language, zone, length and limit come first, and so does a title of the app', async () => {
    const ref = React.createRef<HTMLTimeElement>();
    const day = 1440 * minute;
    await renderIn(
      design,
      <>
        <RelativeTime
          ref={ref}
          id="own"
          title="Last report"
          date={now - 3 * minute}
          now={new Date(now)}
          locale="de-DE"
        />
        <RelativeTime date={now - 3 * minute} now={now} length="narrow" />
        <RelativeTime date={now - 2 * day} now={now} threshold={1} format={{ weekday: 'long' }} />
        <RelativeTime date={new Date(now - 20 * day).toISOString()} now={now} threshold={30} />
        <RelativeTime date={now} mode="date" format={{ timeStyle: 'short', hour12: false }} timeZone="Asia/Tokyo" />
      </>,
      { locale: 'en-US', timeZone: 'Europe/Amsterdam' },
    );
    expect(slots('relative-time').map((time) => time.textContent)).toEqual([
      'vor 3 Minuten',
      '3m ago',
      'Thursday',
      '20 days ago',
      '00:40',
    ]);
    expect(ref.current).toBe(slots('relative-time')[0]);
    expect(ref.current!.matches('#own[title="Last report"]')).toBe(true);
  });

  test('a time can go away and come back', async () => {
    const ref = React.createRef<HTMLTimeElement>();
    const time = (date: number | null): React.ReactElement => <RelativeTime ref={ref} date={date} now={now} />;
    const screen = await renderAgainIn(design, time(now), { locale: 'en-US' });
    await screen.rerender(time(null));
    expect(slot('relative-time').textContent).toBe('–No value');
    expect(slot('relative-time').hasAttribute('datetime')).toBe(false);
    expect(slot('relative-time').title).toBe('');
    await screen.rerender(time(now - 5 * minute));
    expect(slot('relative-time').textContent).toBe('5 minutes ago');
    expect(ref.current).toBe(slot('relative-time'));
  });
});

const [first] = designs;
const design = first!;

test('moves on with the clock', async () => {
  vi.useFakeTimers({ now, toFake: ['Date', 'setInterval', 'clearInterval'] });
  await renderAgainIn(design, <RelativeTime date={now} />, { locale: 'en-US' });
  expect(slot('relative-time').textContent).toBe('now');
  vi.advanceTimersByTime(3 * minute);
  await expect.poll(() => slot('relative-time').textContent).toBe('3 minutes ago');
});

test('puts right what a server in another zone wrote, without a warning', async () => {
  const page = (zone?: string): React.ReactElement => (
    <DesignProvider design={design} timeZone={zone} locale="en-US">
      <RelativeTime date={now} mode="date" format={{ timeStyle: 'short' }} />
    </DesignProvider>
  );
  const container = document.createElement('div');
  document.body.append(container);
  container.innerHTML = renderToString(page('Asia/Tokyo'));
  expect(slot('relative-time').textContent).toContain('12:40');
  const root = hydrateRoot(container, page('America/New_York'));
  await settle();
  expect(slot('relative-time').textContent).toContain('10:40');
  root.unmount();
  container.remove();
});
