import { cropImage, Field, Form, ImageField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settle, slot } from '../support/render';
import { harbourBefore, harbourAfter } from '../../apps/showcase/src/data/file-demo';

async function imageFile(): Promise<File> {
  const blob = await cropImage(harbourBefore.src, { x: 0, y: 0, width: 360, height: 200 });
  return new File([blob], 'harbour.png', { type: blob.type });
}

function paste(file: File): void {
  const data = new DataTransfer();
  data.items.add(file);
  slot('dropzone').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
}

describe.each(designs)('ImageField in $id', (design) => {
  test('shows a validation error from its Field on the dropzone', async () => {
    const screen = await renderIn(
      design,
      <Form>
        <Field label="Picture" name="picture" validate={() => 'Choose a different image.'}>
          <ImageField />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await screen.getByRole('button', { name: 'Save' }).click();
    await expect.element(screen.getByText('Choose a different image.')).toBeVisible();
    expect(slot('dropzone').hasAttribute('data-invalid')).toBe(true);
  });

  test('keeps the name of the file in Remove without printing it on the button', async () => {
    const file = await imageFile();
    const screen = await renderIn(design, <ImageField defaultValue={file} alt="The harbour from the sea" />);
    const remove = screen.getByRole('button', { name: 'Remove harbour.png', exact: true });
    await expect.element(remove).toBeVisible();
    expect(remove.element().textContent).toBe('Remove');
    await expect.element(remove).not.toHaveAccessibleDescription();
  });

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

  test('distinguishes an oversized crop from its loading status', async () => {
    const file = await imageFile();
    let finish!: () => void;
    const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      finish = () => callback(file);
    });
    try {
      const screen = await renderIn(design, <ImageField crop defaultValue={harbourBefore.src} maxSize={1} />);
      await screen.getByRole('button', { name: 'Crop picture' }).click();
      await screen.getByRole('button', { name: 'Apply crop' }).click();
      await expect.poll(() => slot('image-field-message').textContent).toBe('Loading');
      expect(document.querySelector('[data-slot="field-message"]')).toBeNull();
      finish();
      await expect
        .poll(() => document.querySelector('[data-slot="field-message"]')?.textContent)
        .toBe('This file is too large.');
      expect(slot('image-field-message')).toBeEmptyDOMElement();
    } finally {
      encode.mockRestore();
    }
  });

  test('does not publish an encoded crop after a newer picture has arrived', async () => {
    const file = await imageFile();
    let finish!: () => void;
    const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      finish = () => callback(file);
    });
    try {
      const changed = vi.fn();
      const screen = await renderAgainIn(design, <ImageField crop value={harbourBefore.src} onValueChange={changed} />);
      paste(file);
      await screen.getByRole('button', { name: 'Apply crop' }).click();
      await expect.poll(() => encode.mock.calls.length).toBe(1);
      await screen.rerender(<ImageField crop value={harbourAfter.src} onValueChange={(next) => changed(next)} />);
      finish();
      await settle();
      expect(changed).not.toHaveBeenCalled();
      await expect.poll(() => (slot('image-field-preview') as HTMLImageElement).src).toBe(harbourAfter.src);
    } finally {
      encode.mockRestore();
    }
  });

  test('commits a crop only on Apply, and drops a pending crop when the owner changes the value', async () => {
    const onValueChange = vi.fn();
    const screen = await renderAgainIn(
      design,
      <ImageField crop value={harbourBefore.src} onValueChange={onValueChange} />,
    );
    const file = await imageFile();
    const replace = screen.getByRole('button', { name: 'Replace picture' });
    (replace.element() as HTMLElement).focus();
    paste(file);
    const dialog = screen.getByRole('dialog', { name: 'Crop picture' });
    await expect.element(dialog).toBeVisible();
    (screen.getByRole('button', { name: 'Cancel' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.querySelector('[data-slot="dialog"]')).toBeNull();
    await expect.element(replace).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    paste(file);
    await expect.element(dialog).toBeVisible();
    await screen.rerender(<ImageField crop value={harbourAfter.src} onValueChange={onValueChange} />);
    await expect.poll(() => document.querySelector('[data-slot="dialog"]')).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();

    paste(file);
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    await expect.poll(() => onValueChange.mock.lastCall?.[0]?.name).toBe('harbour.png');
    expect(onValueChange.mock.lastCall?.[0]).toBeInstanceOf(File);
  });
});
