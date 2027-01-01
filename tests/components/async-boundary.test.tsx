import { AsyncBoundary, type AsyncStatus, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot } from '../support/render';
import { takeConsoleMessages } from '../support/setup';

function Crossing({ read }: { read: () => string }): React.ReactElement {
  return <p>{read()}</p>;
}

describe.each(designs)('AsyncBoundary in $id', (design) => {
  test('a narrow refresh leaves room for the note without moving or covering existing content', async () => {
    const view = (status: AsyncStatus) => (
      <div style={{ width: 125 }}>
        <AsyncBoundary delay={0} status={status}>
          <TextField aria-label="Crossing" />
        </AsyncBoundary>
        <TextField aria-label="Next" />
      </div>
    );
    const screen = await renderAgainIn(design, view('ready'), { strings: { loading: 'Loading available crossings' } });
    const field = screen.getByRole('textbox', { name: 'Crossing' }).element();
    const next = screen.getByRole('textbox', { name: 'Next' }).element();
    const before = [field.getBoundingClientRect().top, next.getBoundingClientRect().top];
    await screen.rerender(view('refreshing'));
    const note = slot('async-boundary-refreshing');
    expect(note.getBoundingClientRect().top).toBeGreaterThanOrEqual(field.getBoundingClientRect().bottom - 0.5);
    expect(note.getBoundingClientRect().bottom).toBeLessThanOrEqual(next.getBoundingClientRect().top + 0.5);
    expect([field.getBoundingClientRect().top, next.getBoundingClientRect().top]).toEqual(before);
  });
  test('does not change its announcement for a refresh shorter than the delay', async () => {
    const view = (status: AsyncStatus) => (
      <AsyncBoundary status={status} delay={10000}>
        Crossings
      </AsyncBoundary>
    );
    const screen = await renderAgainIn(design, view('ready'));
    const status = screen.getByRole('status').element();
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) => changes.push(...records));
    observer.observe(status, { childList: true, characterData: true, subtree: true });
    try {
      await screen.rerender(view('refreshing'));
      await screen.rerender(view('ready'));
      expect(changes).toHaveLength(0);
    } finally {
      observer.disconnect();
    }
  });
  test('keeps an existing field and its focus while refreshing, then describes stale data', async () => {
    await page.viewport(320, 620);
    const view = (status: AsyncStatus): React.ReactElement => (
      <AsyncBoundary status={status} delay={0} updatedAt={new Date('2026-10-25T10:00:00Z')}>
        <TextField aria-label="Notes" />
      </AsyncBoundary>
    );
    const screen = await renderAgainIn(design, view('ready'), { direction: 'rtl' });
    const input = screen.getByRole('textbox');
    await input.click();
    await userEvent.keyboard('Deck');
    await screen.rerender(view('refreshing'));
    await expect.element(input).toHaveFocus();
    await expect.element(input).toHaveValue('Deck');
    expect(slot('async-boundary-content').getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').element().textContent).toBe('Loading');
    await screen.rerender(view('stale'));
    expect(slot('async-boundary-updated').getAttribute('datetime')).toBe('2026-10-25T10:00:00.000Z');
  });

  test('catches a render failure and tries the child again on retry', async () => {
    let bad = true;
    const failure = new Error('The crossing could not be calculated');
    const onError = vi.fn();
    const screen = await renderIn(
      design,
      <AsyncBoundary
        onError={onError}
        onRetry={() => {
          bad = false;
        }}
      >
        <Crossing
          read={() => {
            if (bad) throw failure;
            return 'Crossing confirmed';
          }}
        />
      </AsyncBoundary>,
    );
    expect(onError).toHaveBeenCalledOnce();
    expect(onError.mock.calls[0]?.[0]).toBe(failure);
    expect(takeConsoleMessages().join(' ')).toContain('Crossing');
    await screen.getByRole('button', { name: 'Try again' }).click();
    await expect.element(screen.getByText('Crossing confirmed')).toBeVisible();
  });

  test('waits for the loader, and can retry a request failure by keyboard', async () => {
    const retry = vi.fn();
    const view = (status: AsyncStatus): React.ReactElement => (
      <AsyncBoundary status={status} onRetry={retry} delay={300} />
    );
    const screen = await renderAgainIn(design, view('loading'));
    expect(document.querySelector('[data-slot="async-boundary-skeleton"]')).toBeNull();
    await expect.poll(() => document.querySelector('[data-slot="async-boundary-skeleton"]') !== null).toBe(true);
    await screen.rerender(view('error'));
    const button = screen.getByRole('button', { name: 'Try again' });
    (button.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(retry).toHaveBeenCalledOnce();
    await screen.rerender(view('empty'));
    await expect.element(screen.getByText('Nothing here yet', { exact: true }).last()).toBeVisible();
  });
});
