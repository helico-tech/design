import { cropImage, ImageCropper } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';
import { harbourBefore } from '../../apps/showcase/src/data/file-demo';

describe.each(designs)('ImageCropper in $id', (design) => {
  test('moves and resizes a square in image pixels, independent of reading direction', async () => {
    const onCrop = vi.fn();
    const screen = await renderIn(design, <ImageCropper src={harbourBefore.src} shape="square" onCrop={onCrop} />, {
      direction: 'rtl',
    });
    const handle = screen.getByRole('group', { name: 'Move crop frame' });
    await expect.element(handle).toBeVisible();
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    expect(onCrop).toHaveBeenLastCalledWith({ x: 81, y: 0, width: 200, height: 200 });
    const width = screen.getByRole('spinbutton', { name: 'Crop width' });
    await width.fill('100');
    await userEvent.keyboard('{Tab}');
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    expect(onCrop).toHaveBeenLastCalledWith({ x: 81, y: 0, width: 100, height: 100 });
  });

  test('exports the requested dimensions as an image blob', async () => {
    const blob = await cropImage(harbourBefore.src, { x: 10, y: 20, width: 30, height: 40 });
    const bitmap = await createImageBitmap(blob);
    expect([blob.type, bitmap.width, bitmap.height]).toEqual(['image/png', 30, 40]);
    bitmap.close();
  });
});
