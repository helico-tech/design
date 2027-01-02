import { Dropzone } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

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

  test('shows a page target only for a file drag and always has a chooser', async () => {
    const screen = await renderIn(design, <Dropzone scope="page" />);
    const overlay = slot('dropzone-page');
    await expect.element(screen.getByRole('button', { name: 'Choose files' })).toBeVisible();
    expect(overlay.hidden).toBe(true);
    const data = new DataTransfer();
    data.items.add(new File(['ok'], 'harbour.png'));
    document.body.dispatchEvent(new DragEvent('dragenter', { bubbles: true, dataTransfer: data }));
    await expect.poll(() => overlay.hidden).toBe(false);
    document.body.dispatchEvent(new DragEvent('dragleave', { bubbles: true, dataTransfer: data }));
    await expect.poll(() => overlay.hidden).toBe(true);
  });
});
