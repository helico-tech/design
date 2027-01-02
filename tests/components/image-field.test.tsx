import { ImageField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot } from '../support/render';
import { harbourBefore, harbourAfter } from '../../apps/showcase/src/data/file-demo';

async function imageFile(): Promise<File> {
  const blob = await (await fetch(harbourBefore.src)).blob();
  return new File([blob], 'harbour.svg', { type: blob.type });
}

function paste(file: File): void {
  const data = new DataTransfer();
  data.items.add(file);
  slot('dropzone').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
}

describe.each(designs)('ImageField in $id', (design) => {
  test('submits a file, frees its preview and restores the original address on reset', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    try {
      const screen = await renderIn(
        design,
        <form>
          <ImageField name="picture" defaultValue={harbourBefore.src} />
          <button type="reset">Reset</button>
        </form>,
      );
      const file = await imageFile();
      paste(file);
      await expect.poll(() => (slot('image-field-preview') as HTMLImageElement).src).toMatch(/^blob:/);
      const url = (slot('image-field-preview') as HTMLImageElement).src;
      expect(new FormData(document.querySelector('form')!).get('picture')).toBe(file);
      await screen.getByRole('button', { name: 'Reset' }).click();
      await expect.poll(() => revoke.mock.calls.flat()).toContain(url);
      expect(new FormData(document.querySelector('form')!).get('picture')).toBe(harbourBefore.src);
    } finally {
      revoke.mockRestore();
    }
  });

  test('commits a crop only on Apply, and drops a pending crop when the owner changes the value', async () => {
    const onValueChange = vi.fn();
    const screen = await renderAgainIn(
      design,
      <ImageField crop value={harbourBefore.src} onValueChange={onValueChange} />,
    );
    const file = await imageFile();
    paste(file);
    const dialog = screen.getByRole('dialog', { name: 'Crop picture' });
    await expect.element(dialog).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();
    paste(file);
    await expect.element(dialog).toBeVisible();
    await screen.rerender(<ImageField crop value={harbourAfter.src} onValueChange={onValueChange} />);
    await expect.element(dialog).not.toBeVisible();
    expect(onValueChange).not.toHaveBeenCalled();

    paste(file);
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    await expect.poll(() => onValueChange.mock.lastCall?.[0]?.name).toBe('harbour.png');
    expect(onValueChange.mock.lastCall?.[0]).toBeInstanceOf(File);
  });
});
