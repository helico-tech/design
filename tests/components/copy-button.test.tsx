import { ControlSizeProvider, CopyButton, Dialog, TextField } from '@helico-tech/ui';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, settle, slot } from '../support/render';

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(designs)('CopyButton in $id', (design) => {
  test('copies, says so and is ready again', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const screen = await renderIn(design, <CopyButton value={() => 'SK112'} label="Copy the number" showLabel />);
    await screen.getByRole('button', { name: 'Copy the number' }).click();
    expect(write).toHaveBeenCalledWith('SK112');
    await expect.element(screen.getByRole('status')).toHaveTextContent('Copied');
    // The name stays: a screen reader would say a new one on top of the message.
    await expect.element(screen.getByRole('button', { name: 'Copy the number' })).toHaveFocus();
    expect(slot('copy-button').hasAttribute('data-complete')).toBe(true);
    await expect.poll(() => slot('copy-button').hasAttribute('data-complete'), { timeout: 4000 }).toBe(false);
  });

  test('waits for a text that is made now, and leaves the focus where people went', async () => {
    const written: Promise<Blob | string>[] = [];
    // Safari only copies when it is asked at once, so the button gives it a promise.
    vi.spyOn(navigator.clipboard, 'write').mockImplementation(async (items) => {
      written.push(items[0]!.getType('text/plain'));
      await written[0];
    });
    let answer = (_text: string): void => undefined;
    const onCopy = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <CopyButton value={() => new Promise((resolve) => (answer = resolve))} label="Copy a link" onCopy={onCopy} />
        <TextField aria-label="Name" />
      </>,
    );
    await screen.getByRole('button', { name: 'Copy a link' }).click();
    expect(written).toHaveLength(1);
    const field = screen.getByRole('textbox', { name: 'Name' });
    await field.click();
    expect(onCopy).not.toHaveBeenCalled();
    answer('https://ferry.example/7F3K');
    await expect.poll(() => onCopy.mock.calls.length).toBe(1);
    const blob = await written[0]!;
    expect(typeof blob === 'string' ? blob : await blob.text()).toBe('https://ferry.example/7F3K');
    await expect.element(field).toHaveFocus();
  });

  test('says it when the text could not be made', async () => {
    const onCopy = vi.fn();
    const screen = await renderIn(design, <CopyButton value={() => Promise.reject(new Error('No'))} onCopy={onCopy} />);
    await screen.getByRole('button', { name: 'Copy' }).click();
    await expect.element(screen.getByRole('status')).toHaveTextContent('Could not copy');
    expect(onCopy).not.toHaveBeenCalled();
  });

  test('works on a page that is not safe, in a dialog too', async () => {
    vi.spyOn(window, 'isSecureContext', 'get').mockReturnValue(false);
    let copied = '';
    vi.spyOn(document, 'execCommand').mockImplementation(() => {
      copied = getSelection()?.toString() || (document.activeElement as HTMLTextAreaElement).value;
      return true;
    });
    const screen = await renderIn(
      design,
      <Dialog title="Link" defaultOpen>
        <CopyButton value="SK112" />
      </Dialog>,
    );
    const button = screen.getByRole('button', { name: 'Copy' });
    await button.click();
    await expect.poll(() => copied).toBe('SK112');
    await expect.element(button).toHaveFocus();
    expect(document.querySelectorAll('textarea')).toHaveLength(0);
  });

  test('is as wide before as after, in other languages too', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const strings = { copy: 'Kopieren', copied: 'In die Zwischenablage kopiert', copyFailed: 'Fehler' };
    const screen = await renderIn(design, <CopyButton value="SK112" showLabel />, { strings });
    const button = screen.getByRole('button', { name: 'Kopieren' });
    const width = (): number => button.element().getBoundingClientRect().width;
    const before = width();
    const [shown] = slot('copy-button-words').children;
    expect(shown!.textContent).toBe('Kopieren');
    await button.click();
    await expect.poll(() => slot('copy-button-words').firstElementChild!.textContent).toBe(strings.copied);
    expect(width()).toBe(before);
    // People see one of them, and a screen reader hears none: the button has its name.
    const seen = [...slot('copy-button-words').children].filter((words) =>
      words.checkVisibility({ visibilityProperty: true }),
    );
    expect(seen).toHaveLength(1);
  });

  test('takes its size from around it, and gives the rest to the button', async () => {
    const ref = vi.fn();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const screen = await renderIn(
      design,
      <ControlSizeProvider size="xs">
        <p id="hint">For your papers</p>
        <CopyButton value="SK112" ref={ref} id="copy" aria-describedby="hint" className="mine" disabled />
      </ControlSizeProvider>,
    );
    const button = screen.getByRole('button', { name: 'Copy' });
    expect(ref).toHaveBeenCalledWith(button.element());
    await expect.element(button).toHaveAttribute('data-size', 'xs');
    await expect.element(button).toHaveAttribute('id', 'copy');
    await expect.element(button).toHaveClass('mine');
    await expect.element(button).toHaveAccessibleDescription('For your papers');
    (button.element() as HTMLElement).click();
    await settle();
    expect(write).not.toHaveBeenCalled();
  });

  test('says it when the browser refuses', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('No'));
    const screen = await renderIn(design, <CopyButton value="SK112" />);
    await screen.getByRole('button', { name: 'Copy' }).click();
    await expect.element(screen.getByRole('status')).toHaveTextContent('Could not copy');
    expect(slot('copy-button').hasAttribute('data-complete')).toBe(false);
  });

  test('says it as long after the second press as after the first', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const screen = await renderIn(design, <CopyButton value="SK112" />);
    const button = screen.getByRole('button', { name: 'Copy' }).element() as HTMLElement;
    const isDone = (): boolean => slot('copy-button').hasAttribute('data-complete');
    button.click();
    await expect.poll(isDone).toBe(true);
    const first = performance.now();
    await settle(1200);
    button.click();
    const second = performance.now();
    await expect.poll(isDone, { timeout: 6000, interval: 20 }).toBe(false);
    const [shown, late] = [performance.now() - first, second - first];
    // With the clock of the first press it would be gone that much earlier.
    expect(shown).toBeGreaterThan(late + 1500);
  });
});
