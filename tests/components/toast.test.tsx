import { Button, createToastQueue, Toaster } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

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
});
