import { Button, Dropzone } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot } from '../support/render';

describe.each(designs)('Dropzone in $id', (design) => {
  test('validates dropped, pasted and chosen files, and submits the accepted ones', async () => {
    const onFiles = vi.fn();
    const onReject = vi.fn();
    await renderIn(
      design,
      <form>
        <Dropzone name="pictures" multiple accept="image/*" maxSize={3} onFiles={onFiles} onReject={onReject}>
          Pictures only
        </Dropzone>
      </form>,
    );
    const good = new File(['ok'], 'harbour.png', { type: 'image/png' });
    const large = new File(['oversize'], 'wide.png', { type: 'image/png' });
    const text = new File(['x'], 'note.txt', { type: 'text/plain' });
    const data = new DataTransfer();
    for (const file of [good, large, text]) data.items.add(file);
    const zone = slot('dropzone');
    const input = slot('file-button-input') as HTMLInputElement;
    const enter = (type: string, target: Element): void => {
      target.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
    };
    enter('dragenter', zone);
    enter('dragenter', slot('button-label'));
    enter('dragleave', zone);
    await expect.poll(() => zone.hasAttribute('data-target')).toBe(true);
    enter('drop', zone);
    zone.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    input.files = data.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onFiles.mock.calls).toEqual([[[good]], [[good]], [[good]]]);
    expect(onReject.mock.calls[0]?.[0]).toEqual([
      { file: large, reason: 'size', message: expect.any(String) },
      { file: text, reason: 'type', message: expect.any(String) },
    ]);
    expect(onReject).toHaveBeenCalledTimes(3);
    expect(new FormData(input.form!).getAll('pictures')).toEqual([good]);
  });

  test('marks its instructions and chooser as unavailable together', async () => {
    const screen = await renderIn(design, <Dropzone aria-label="Attachments" disabled />);
    const group = screen.getByRole('group', { name: 'Attachments' });
    await expect.element(group).toHaveAttribute('aria-disabled', 'true');
    await expect.element(group.getByText('Drop files here')).toBeVisible();
    await expect.element(group.getByRole('button')).toBeDisabled();
  });

  test('shows no button for the page, and a button of the app opens the same chooser', async () => {
    const onFiles = vi.fn();
    const onReject = vi.fn();
    function Page({ off = false }: { off?: boolean }): React.ReactElement {
      const chooser = React.useRef<HTMLInputElement>(null);
      return (
        <main>
          <Button onClick={() => chooser.current?.click()}>Upload</Button>
          <Dropzone
            scope="page"
            accept="image/*"
            disabled={off}
            inputRef={chooser}
            onFiles={onFiles}
            onReject={onReject}
          />
        </main>
      );
    }
    const screen = await renderAgainIn(design, <Page />);
    expect(
      screen
        .getByRole('button')
        .elements()
        .map((one) => one.textContent),
    ).toEqual(['Upload']);
    expect(screen.getByRole('group').elements()).toEqual([]);
    expect(slot('dropzone').getBoundingClientRect().height).toBe(0);
    await pressTab();
    await pressTab();
    // Nobody can come to a place that they do not see.
    expect(slot('dropzone').contains(document.activeElement)).toBe(false);

    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    const opened = vi.fn((event: Event) => event.preventDefault());
    input.addEventListener('click', opened);
    const good = new File(['ok'], 'harbour.png', { type: 'image/png' });
    const choose = async (file: File): Promise<void> => {
      await userEvent.click(screen.getByRole('button', { name: 'Upload' }));
      // The browser says nothing when people choose the file that it still has.
      expect(input.files).toHaveLength(0);
      const data = new DataTransfer();
      data.items.add(file);
      input.files = data.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    await choose(good);
    await choose(good);
    expect(onFiles.mock.calls).toEqual([[[good]], [[good]]]);
    await choose(new File(['no'], 'report.txt', { type: 'text/plain' }));
    expect(onReject).toHaveBeenCalledTimes(1);
    await expect
      .element(screen.getByRole('status'))
      .toHaveTextContent('report.txt: This kind of file is not accepted.');
    opened.mockClear();
    await screen.rerender(<Page off />);
    await userEvent.click(screen.getByRole('button', { name: 'Upload' }));
    expect(opened).not.toHaveBeenCalled();
  });

  test('shows a page target only for a file drag', async () => {
    const screen = await renderIn(
      design,
      <>
        <Dropzone scope="page" />
        <div style={{ position: 'relative', zIndex: 5 }}>
          <Button>Page action</Button>
        </div>
      </>,
    );
    const overlay = slot('dropzone-page');
    expect(overlay.hidden).toBe(true);
    const data = new DataTransfer();
    data.items.add(new File(['ok'], 'harbour.png'));
    document.body.dispatchEvent(new DragEvent('dragenter', { bubbles: true, dataTransfer: data }));
    await expect.poll(() => overlay.hidden).toBe(false);
    const action = screen.getByRole('button', { name: 'Page action' }).element().getBoundingClientRect();
    // Hit testing normally passes straight through the overlay. Enable it briefly to check paint order.
    overlay.style.pointerEvents = 'auto';
    expect(document.elementFromPoint(action.x + action.width / 2, action.y + action.height / 2)).toBe(overlay);
    overlay.style.removeProperty('pointer-events');
    document.body.dispatchEvent(new DragEvent('dragleave', { bubbles: true, dataTransfer: data }));
    await expect.poll(() => overlay.hidden).toBe(true);
  });
});
