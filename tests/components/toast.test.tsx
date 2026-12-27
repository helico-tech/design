import {
  Button,
  createToastQueue,
  DesignProvider,
  Dialog,
  TextField,
  Toaster,
  type ToasterProps,
  type ToastQueue,
} from '@helico-tech/ui';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';
import { takeConsoleMessages } from '../support/setup';

const titles = (): (string | null)[] => slots('toast-title').map((one) => one.textContent);
const dismiss = (): Promise<void> => page.getByRole('button', { name: 'Dismiss' }).first().click();
/** The ones that people see: more than fit wait out of view. */
const seen = (): (string | null)[] =>
  slots('toast')
    .filter((one) => one.getClientRects().length > 0)
    .map((one) => one.querySelector('[data-slot="toast-title"]')!.textContent);

describe.each(designs)('Toast in $id', (design) => {
  test('shows a message from outside React, also one from before the page was there', async () => {
    const queue = createToastQueue();
    queue('Early');
    await renderIn(design, <Toaster queue={queue} />);
    await expect.element(page.getByText('Early')).toBeVisible();
    queue('Late', { tone: 'success', description: 'All of it' });
    await expect.element(page.getByText('All of it')).toBeVisible();
    expect(slots('toast').map((one) => one.dataset['tone'])).toContain('success');
  });

  test('runs an action once, and closes', async () => {
    const onClick = vi.fn();
    const queue = createToastQueue();
    await renderIn(design, <Toaster queue={queue} />);
    queue('Cancelled', { action: { label: 'Undo', onClick } });
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(() => slots('toast').length).toBe(0);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('goes away in time, but not a problem', async () => {
    const queue = createToastQueue();
    await renderIn(design, <Toaster queue={queue} />);
    queue('Short', { duration: 50 });
    queue('Broken', { tone: 'danger' });
    await expect.poll(() => slots('toast-title').map((one) => one.textContent)).toEqual(['Broken']);
    await settle();
    expect(slots('toast')).toHaveLength(1);
  });

  test('tells how a promise ended', async () => {
    const queue = createToastQueue();
    await renderIn(design, <Toaster queue={queue} />);
    let finish = (_cars: number): void => undefined;
    const work = new Promise<number>((resolve) => {
      finish = resolve;
    });
    const given = queue.promise(work, { loading: 'Printing', success: (cars) => `${cars} tickets`, error: 'No paper' });
    expect(given).toBe(work);
    await expect.poll(() => slot('toast').hasAttribute('data-loading')).toBe(true);
    finish(48);
    await expect.poll(() => slot('toast-title').textContent).toBe('48 tickets');
    expect(slot('toast').hasAttribute('data-loading')).toBe(false);
    expect(slot('toast').dataset['tone']).toBe('success');
  });

  test('is reached with F6', async () => {
    const queue = createToastQueue();
    const screen = await renderIn(
      design,
      <>
        <Button>Before</Button>
        <Toaster queue={queue} />
      </>,
    );
    queue('Cancelled', { action: { label: 'Undo', onClick: () => undefined } });
    await expect.poll(() => slots('toast').length).toBe(1);
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
    await userEvent.keyboard('{F6}');
    await expect.poll(() => document.activeElement?.closest('[data-slot="toast-viewport"]')).not.toBeNull();
    // And back, to where they were.
    await userEvent.keyboard('{F6}');
    await expect.element(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  async function start(props?: ToasterProps, around: React.ReactNode = null): Promise<ToastQueue> {
    const queue = createToastQueue();
    await renderIn(
      design,
      <>
        {around}
        <Toaster queue={queue} {...props} />
      </>,
    );
    return queue;
  }

  test('puts a message with the same id in the place of the old one', async () => {
    const queue = await start();
    expect(queue('Sending', { id: 'mail', description: '48 letters', duration: 'stay' })).toBe('mail');
    await expect.element(page.getByText('48 letters')).toBeVisible();
    queue('Sent', { id: 'mail', tone: 'success', duration: 'stay' });
    await expect.poll(titles).toEqual(['Sent']);
    // Nothing of the old one is left.
    expect(slots('toast-description')).toHaveLength(0);
    expect(slot('toast').dataset['tone']).toBe('success');
  });

  test('closes one, or all of them, and tells each app once', async () => {
    const [onFirst, onSecond] = [vi.fn(), vi.fn()];
    const queue = await start();
    const first = queue('First', { duration: 'stay', onClose: onFirst });
    queue('Second', { duration: 'stay', onClose: onSecond });
    queue('Third', { duration: 'stay' });
    await expect.poll(() => titles().length).toBe(3);
    queue.close(first);
    await expect.poll(titles).toEqual(['Third', 'Second']);
    expect(onFirst).toHaveBeenCalledTimes(1);
    expect(onSecond).not.toHaveBeenCalled();
    queue.close();
    await expect.poll(titles).toEqual([]);
    expect(onSecond).toHaveBeenCalledTimes(1);
    expect(onFirst).toHaveBeenCalledTimes(1);
  });

  test('says how a promise failed, also after people closed the message', async () => {
    const queue = await start();
    let fail = (_reason: Error): void => undefined;
    const print = (): Promise<never> =>
      new Promise((_resolve, reject) => {
        fail = reject;
      });
    const options = {
      loading: 'Printing',
      success: { title: 'Printed', description: '48 tickets' },
      error: (reason: unknown) => (reason as Error).message,
    };
    const first = queue.promise(print(), options);
    await expect.poll(titles).toEqual(['Printing']);
    fail(new Error('No paper'));
    // The app gets the same error.
    await expect(first).rejects.toThrow('No paper');
    await expect.poll(titles).toEqual(['No paper']);
    expect(slot('toast').dataset['tone']).toBe('danger');
    queue.close();
    await expect.poll(titles).toEqual([]);

    const second = queue.promise(print(), options);
    await expect.poll(titles).toEqual(['Printing']);
    await dismiss();
    await expect.poll(titles).toEqual([]);
    fail(new Error('No ink'));
    await expect(second).rejects.toThrow('No ink');
    await expect.poll(titles).toEqual(['No ink']);
    queue.close();
    await expect.poll(titles).toEqual([]);

    // That it went well is no news for who closed it.
    let finish = (): void => undefined;
    const third = queue.promise(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
      options,
    );
    await expect.poll(titles).toEqual(['Printing']);
    await dismiss();
    await expect.poll(titles).toEqual([]);
    finish();
    await third;
    await settle();
    expect(titles()).toEqual([]);
  });

  test('takes a success with more than a title', async () => {
    const queue = await start();
    const success = { title: 'Printed', description: '48 tickets', duration: 'stay' } as const;
    await queue.promise(Promise.resolve(), { loading: 'Printing', success, error: 'No paper' });
    await expect.element(page.getByText('48 tickets')).toBeVisible();
    expect(slot('toast').dataset['tone']).toBe('success');
  });

  test('shows as many as the app wants, and the others when there is room', async () => {
    const queue = await start({ limit: 2 });
    for (const title of ['One', 'Two', 'Three']) queue(title, { duration: 'stay' });
    await expect.poll(seen).toEqual(['Three', 'Two']);
    await dismiss();
    await expect.poll(seen).toEqual(['Two', 'One']);
  });

  test('an action can show the next message in the place of its own', async () => {
    const queue = await start();
    const undo = { label: 'Undo', onClick: () => void queue('Back again', { id: 'crossing', duration: 'stay' }) };
    queue('Cancelled', { id: 'crossing', action: undo });
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(titles).toEqual(['Back again']);
    await settle();
    expect(titles()).toEqual(['Back again']);
  });

  test('gives the keyboard to the next message when one goes away, and back to the page after the last', async () => {
    const queue = await start({}, <Button>Before</Button>);
    queue('First', { duration: 'stay' });
    queue('Second', { duration: 'stay' });
    await expect.poll(() => titles().length).toBe(2);
    await pressTab();
    await userEvent.keyboard('{F6}');
    const message = (): string | null | undefined =>
      document.activeElement?.closest('[data-slot="toast"]')?.querySelector('[data-slot="toast-title"]')?.textContent;
    await pressTab();
    await expect.poll(message).toBe('Second');
    await userEvent.keyboard('{Escape}');
    await expect.poll(titles).toEqual(['First']);
    await expect.poll(message).toBe('First');
    await userEvent.keyboard('{Escape}');
    await expect.poll(titles).toEqual([]);
    await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  test('waits under the pointer', async () => {
    const queue = await start();
    queue('Sent', { duration: 400 });
    await expect.poll(titles).toEqual(['Sent']);
    await userEvent.hover(slot('toast-title'));
    await settle(700);
    expect(titles()).toEqual(['Sent']);
    await commands.movePointerAway();
    await expect.poll(titles).toEqual([]);
  });

  test('does not close a dialog when people close the message above it', async () => {
    const queue = await start(
      {},
      <Dialog title="Edit" defaultOpen>
        Text
      </Dialog>,
    );
    queue('Sent', { duration: 'stay' });
    await expect.poll(titles).toEqual(['Sent']);
    await dismiss();
    await expect.poll(titles).toEqual([]);
    expect(slots('dialog')).toHaveLength(1);
  });

  test('waits for the browser when the page comes from a server', () => {
    const queue = createToastQueue();
    queue('Early');
    const html = renderToString(
      <DesignProvider design={design}>
        <Toaster queue={queue} />
      </DesignProvider>,
    );
    expect(html).not.toContain('Early');
    expect(html).not.toContain('data-slot="toast');
  });

  test('is found by a screen reader without the focus, and says itself once', async () => {
    const queue = await start();
    queue('Sent', { duration: 'stay' });
    queue('Not saved', { tone: 'danger', description: 'No answer', action: { label: 'Again', onClick: vi.fn() } });
    // A phone has no F6: there people go from one thing to the next, and must be able to close it.
    const problem = page.getByRole('alertdialog', { name: 'Not saved' });
    await expect.element(problem).toHaveAccessibleDescription('No answer');
    await expect.element(problem.getByRole('button', { name: 'Again' })).toBeVisible();
    await expect.element(problem.getByRole('button', { name: 'Dismiss' })).toBeVisible();
    await expect.element(page.getByRole('dialog', { name: 'Sent' }).getByRole('button')).toBeVisible();
    // At once and by itself. The message is then not also said as a change of the list, and never its cross.
    expect(
      page
        .getByRole('alert')
        .elements()
        .map((alert) => alert.textContent),
    ).toEqual(['Not savedNo answer']);
    expect(problem.element().getAttribute('aria-live')).toBe('off');
    expect(page.getByRole('dialog', { name: 'Sent' }).element().hasAttribute('aria-live')).toBe(false);
    for (const cross of slots('toast-close')) expect(cross.getAttribute('aria-live')).toBe('off');
    expect(slot('toast-viewport').getAttribute('aria-live')).toBe('polite');
  });

  test('works in the strict mode of React, and with a second place for some messages', async () => {
    const [app, chat] = [createToastQueue(), createToastQueue()];
    app('Early', { duration: 'stay' });
    await renderIn(
      design,
      <React.StrictMode>
        <Toaster queue={app} />
        <Toaster queue={chat} />
      </React.StrictMode>,
    );
    await expect.poll(titles).toEqual(['Early']);
    chat('Ines is here', { duration: 'stay' });
    await expect.poll(() => slots('toast-viewport').map((place) => place.textContent)).toHaveLength(2);
    await expect.poll(() => slots('toast-viewport')[1]!.textContent).toContain('Ines is here');
    expect(slots('toast-viewport')[0]!.textContent).not.toContain('Ines');
  });

  test('has words for its tone, and speaks the language of the app', async () => {
    const queue = createToastQueue();
    await renderIn(design, <Toaster queue={queue} />, {
      strings: { notifications: 'Meldungen', dismiss: 'Schließen', toneWarning: 'Warnung' },
    });
    queue('Zwei Autos passen nicht', { tone: 'warning', duration: 'stay' });
    queue('Gesendet', { duration: 'stay' });
    await expect.poll(() => titles().length).toBe(2);
    expect(slot('toast-viewport').getAttribute('aria-label')).toBe('Meldungen');
    // Not only a colour. A neutral one has no sign.
    expect(slots('toast-icon').map((icon) => icon.textContent)).toEqual(['Warnung']);
    expect(page.getByRole('button', { name: 'Schließen' }).elements()).toHaveLength(2);
  });

  test('has room for long words on the smallest phone, and lets the page around it work', async () => {
    await page.viewport(320, 480);
    const onClick = vi.fn();
    const queue = await start({}, <Button onClick={onClick}>Before</Button>);
    queue('Donaudampfschifffahrtsgesellschaftskapitänsmütze', {
      description: 'Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz',
      action: { label: 'Rückgängig', onClick: () => undefined },
      duration: 'stay',
      tone: 'danger',
    });
    await expect.poll(() => slots('toast').length).toBe(1);
    const box = slot('toast').getBoundingClientRect();
    expect([box.left >= 0, box.right <= 320]).toEqual([true, true]);
    for (const part of ['toast-title', 'toast-description', 'toast-text'])
      expect(slot(part).scrollWidth, part).toBeLessThanOrEqual(slot(part).clientWidth + 1);
    for (const part of ['toast-action', 'toast-close']) {
      const button = slot(part).firstElementChild!.getBoundingClientRect();
      expect(button.right, part).toBeLessThanOrEqual(box.right + 1);
      expect(button.left, part).toBeGreaterThanOrEqual(box.left);
    }
    // The area around the messages takes no press.
    expect(getComputedStyle(slot('toast-viewport')).pointerEvents).toBe('none');
    expect(getComputedStyle(slot('toast')).pointerEvents).toBe('auto');
  });

  test('closes with Escape without the dialog under it, where people were typing', async () => {
    const queue = await start(
      {},
      <Dialog title="Edit" defaultOpen>
        <TextField aria-label="Name" />
      </Dialog>,
    );
    const name = page.getByRole('textbox', { name: 'Name' });
    await name.click();
    await userEvent.keyboard('Meridiaan');
    queue('Sent', { duration: 'stay' });
    await expect.poll(titles).toEqual(['Sent']);
    await userEvent.keyboard('{F6}');
    await pressTab();
    await expect.poll(() => document.activeElement?.closest('[data-slot="toast"]') !== null).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.poll(titles).toEqual([]);
    await settle();
    expect(slots('dialog')).toHaveLength(1);
    await expect.element(name).toHaveFocus();
    await expect.element(name).toHaveValue('Meridiaan');
  });

  test('every message is seen for its own time, also when there is no room for it yet', async () => {
    const queue = await start({ limit: 1 });
    const was = new Set<string | null>();
    const watch = setInterval(() => {
      for (const title of seen()) was.add(title);
    }, 20);
    for (const title of ['One', 'Two', 'Three']) queue(title, { duration: 300 });
    await expect.poll(() => slots('toast').length, { timeout: 8000 }).toBe(3);
    await expect.poll(() => slots('toast').length, { timeout: 8000 }).toBe(0);
    clearInterval(watch);
    expect([...was]).toEqual(['Three', 'Two', 'One']);
  });

  test.each([Infinity, 2 ** 31, 1e12])('stays for a time that no clock has: %s', async (duration) => {
    const queue = await start();
    queue('Sent', { duration });
    await expect.poll(titles).toEqual(['Sent']);
    await settle(300);
    expect(titles()).toEqual(['Sent']);
  });

  test('there is more time for more words, and for an action', async () => {
    const queue = await start({ limit: 5 });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    try {
      const description = 'word '.repeat(30);
      queue('Short');
      queue('Action', { action: { label: 'Undo', onClick: () => undefined } });
      queue('Long', { description });
      const after = async (time: number, left: string[]): Promise<void> => {
        await vi.advanceTimersByTimeAsync(time);
        await expect
          .poll(() =>
            titles()
              .map(String)
              .toSorted((a, b) => a.localeCompare(b)),
          )
          .toEqual(left);
      };
      await after(0, ['Action', 'Long', 'Short']);
      await after(4500, ['Action', 'Long', 'Short']);
      await after(1500, ['Action', 'Long']);
      await after(3000, ['Long']);
      await after(4000, []);
    } finally {
      vi.useRealTimers();
    }
  });

  test('says how a promise ended when its place went away and came back', async () => {
    const queue = createToastQueue();
    const place = <Toaster queue={queue} />;
    const screen = await renderIn(design, place);
    let finish = (): void => undefined;
    const work = new Promise<void>((resolve) => {
      finish = resolve;
    });
    void queue.promise(work, { loading: 'Printing', success: 'Printed', error: 'No paper' });
    await expect.poll(titles).toEqual(['Printing']);
    await screen.unmount();
    await renderIn(design, place);
    finish();
    await expect.poll(titles).toEqual(['Printed']);
    expect(slot('toast').hasAttribute('data-loading')).toBe(false);
  });

  test('does not wait for ever when the words of the app break', async () => {
    const queue = await start();
    const mistakes: unknown[] = [];
    const hear = (event: PromiseRejectionEvent): void => {
      event.preventDefault();
      event.stopImmediatePropagation();
      mistakes.push((event.reason as Error).message);
    };
    addEventListener('unhandledrejection', hear, { capture: true });
    const success = (): never => {
      throw new Error('No words');
    };
    await queue.promise(Promise.resolve(), { loading: 'Printing', success, error: 'No paper' });
    await expect.poll(() => mistakes).toEqual(['No words']);
    await expect.poll(titles).toEqual([]);
    removeEventListener('unhandledrejection', hear, { capture: true });
    // The tests also write it down.
    takeConsoleMessages();
  });

  test('its words are not a narrow column beside a long action on a phone', async () => {
    await page.viewport(320, 640);
    const queue = await start();
    queue('Überfahrt nicht gespeichert', {
      description: 'Der Server hat nicht geantwortet. Ihre Angaben sind noch da.',
      action: { label: 'Noch einmal versuchen', onClick: () => undefined },
      tone: 'danger',
    });
    await expect.poll(() => slots('toast').length).toBe(1);
    const [text, toast] = [slot('toast-text'), slot('toast')].map((part) => part.getBoundingClientRect());
    if (packagedDesigns.includes(design)) expect(text!.width).toBeGreaterThan(160);
    expect(toast!.height).toBeLessThan(220);
  });
});
