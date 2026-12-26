import { Button, ConfirmDialog, DesignProvider } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { designs } from '../support/designs';
import { pressTab, pressTabBack, renderIn, settle, slot, slots } from '../support/render';

const closed = async (): Promise<void> => {
  await expect.poll(() => slots('confirm-dialog').length).toBe(0);
};

describe.each(designs)('ConfirmDialog in $id', (design) => {
  test('starts on the safe button when something is lost', async () => {
    const onConfirm = vi.fn();
    const screen = await renderIn(
      design,
      <ConfirmDialog
        tone="danger"
        title="Delete the ship?"
        description="You cannot undo this."
        confirmText="Delete"
        trigger={<Button>Open</Button>}
        onConfirm={onConfirm}
      />,
    );
    await screen.getByRole('button', { name: 'Open' }).click();
    const dialog = screen.getByRole('alertdialog', { name: 'Delete the ship?' });
    await expect.element(dialog).toHaveAccessibleDescription('You cannot undo this.');
    await expect.element(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    // It is a question, so a press beside it is no answer.
    await userEvent.click(slot('confirm-dialog-viewport'), { position: { x: 5, y: 700 } });
    await settle();
    expect(slots('confirm-dialog')).toHaveLength(1);
    await pressTab();
    expect(slot('confirm-dialog').contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(onConfirm).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });

  test('starts on the action when nothing is lost', async () => {
    const onConfirm = vi.fn();
    const screen = await renderIn(
      design,
      <ConfirmDialog title="Publish?" confirmText="Publish" defaultOpen onConfirm={onConfirm} />,
    );
    await expect.element(screen.getByRole('button', { name: 'Publish' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await closed();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('waits for the word that must be typed', async () => {
    const onConfirm = vi.fn();
    const screen = await renderIn(
      design,
      <ConfirmDialog
        tone="danger"
        title="Remove?"
        confirmText="Remove"
        requireTyping="Tij"
        defaultOpen
        onConfirm={onConfirm}
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Type “Tij” to confirm' });
    await expect.element(input).toHaveFocus();
    await userEvent.keyboard('Ti{Enter}');
    await settle();
    expect(onConfirm).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('button', { name: 'Remove' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('j{Enter}');
    await closed();
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('stays open while it works, says what failed, and can be tried again', async () => {
    const answers: { resolve: () => void; reject: (reason: Error) => void }[] = [];
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          answers.push({ resolve, reject });
        }),
    );
    const screen = await renderIn(
      design,
      <ConfirmDialog title="Publish?" confirmText="Publish" defaultOpen onConfirm={onConfirm} />,
    );
    const publish = screen.getByRole('button', { name: /^Publish/ });
    await publish.click();
    await expect.element(publish).toHaveAttribute('aria-busy', 'true');
    await userEvent.keyboard('{Escape}');
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(slots('confirm-dialog')).toHaveLength(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    answers[0]?.reject(new Error('The server does not answer.'));
    await expect.element(screen.getByRole('alert')).toHaveTextContent('The server does not answer.');
    await publish.click();
    await expect.poll(() => slots('confirm-dialog-error').length).toBe(0);
    answers[1]?.resolve();
    await closed();
  });

  test('asks again each time that the app opens it', async () => {
    const onConfirm = vi.fn(() => Promise.reject(new Error('The server does not answer.')));
    const onOpenChange = vi.fn();
    const at = (open: boolean): React.ReactElement => (
      <DesignProvider design={design}>
        <ConfirmDialog
          title="Remove?"
          confirmText="Remove"
          requireTyping="Tij"
          open={open}
          onOpenChange={onOpenChange}
          onConfirm={onConfirm}
        />
      </DesignProvider>
    );
    const screen = await render(at(true));
    const input = screen.getByRole('textbox', { name: 'Type “Tij” to confirm' });
    await userEvent.fill(input, 'Tij');
    await screen.getByRole('button', { name: 'Remove' }).click();
    await expect.element(screen.getByRole('alert')).toHaveTextContent('The server does not answer.');
    await screen.getByRole('button', { name: 'Cancel' }).click();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await screen.rerender(at(false));
    await closed();
    await screen.rerender(at(true));
    await expect.element(input).toHaveValue('');
    expect(slots('confirm-dialog-error')).toHaveLength(0);
    await expect.element(screen.getByRole('button', { name: 'Remove' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('an answer to an earlier question does not close this one', async () => {
    const answers: (() => void)[] = [];
    const onOpenChange = vi.fn();
    const at = (open: boolean, title: string): React.ReactElement => (
      <DesignProvider design={design}>
        <ConfirmDialog
          title={title}
          confirmText="Publish"
          open={open}
          onOpenChange={onOpenChange}
          onConfirm={() => new Promise((resolve) => answers.push(resolve))}
        />
      </DesignProvider>
    );
    const screen = await render(at(true, 'Publish?'));
    await screen.getByRole('button', { name: 'Publish' }).click();
    await screen.rerender(at(false, 'Publish?'));
    await screen.rerender(at(true, 'Publish another one?'));
    await expect.element(screen.getByRole('button', { name: 'Publish' })).not.toHaveAttribute('aria-busy');
    answers[0]?.();
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('keeps its buttons in a small window, however long the text is', async () => {
    await page.viewport(320, 400);
    const description = 'Passengers get their money back, and the berth is free for others. '.repeat(21);
    const screen = await renderIn(
      design,
      <ConfirmDialog
        tone="danger"
        title="Remove the ship?"
        description={
          <>
            {description}
            <ul>
              <li>More than a line of text is allowed here.</li>
            </ul>
          </>
        }
        confirmText="Remove"
        defaultOpen
        onConfirm={() => {}}
      />,
    );
    await expect.element(screen.getByRole('button', { name: 'Remove' })).toBeInViewport({ ratio: 1 });
    await expect.element(screen.getByRole('button', { name: 'Cancel' })).toBeInViewport({ ratio: 1 });
    const body = slot('confirm-dialog-body');
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    // The keyboard can read it to the end.
    await pressTabBack();
    await expect.element(body).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.poll(() => body.scrollTop).toBeGreaterThan(0);
  });
});
