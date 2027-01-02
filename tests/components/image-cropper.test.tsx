import { cropImage, ImageCropper } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';
import { harbourBefore } from '../../apps/showcase/src/data/file-demo';

describe.each(designs)('ImageCropper in $id', (design) => {
  test('shows the pixel field labels and rounds zoom to a percentage', async () => {
    const screen = await renderIn(design, <ImageCropper src={harbourBefore.src} zoom={1.35} onCrop={vi.fn()} />);
    await expect.element(screen.getByText('Crop left edge', { exact: true })).toBeVisible();
    await expect.element(screen.getByText('Crop top edge', { exact: true })).toBeVisible();
    await expect.element(screen.getByText('Crop width', { exact: true })).toBeVisible();
    await expect.element(screen.getByText('Crop height', { exact: true })).toBeVisible();
    await expect.element(screen.getByText('135%', { exact: true })).toBeVisible();
    await expect.element(screen.getByRole('slider', { name: 'Crop zoom' })).toHaveAttribute('aria-valuetext', '135%');
  });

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
    const width = screen.getByRole('textbox', { name: 'Crop width' });
    await width.fill('100');
    await userEvent.keyboard('{Tab}');
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    expect(onCrop).toHaveBeenLastCalledWith({ x: 81, y: 0, width: 100, height: 100 });
  });

  test('drags the frame by the corresponding number of source pixels', async () => {
    const onCrop = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 360 }}>
        <ImageCropper src={harbourBefore.src} zoom={2} onCrop={onCrop} />
      </div>,
    );
    await expect.element(screen.getByRole('group', { name: 'Move crop frame' })).toBeVisible();
    const frame = slot('crop-frame').getBoundingClientRect();
    await server.commands.pointer('move', frame.left + 20, frame.top + 20);
    await server.commands.pointer('down');
    await server.commands.pointer('move', frame.left + 40, frame.top + 20);
    await server.commands.pointer('up');
    await screen.getByRole('button', { name: 'Apply crop' }).click();
    expect(onCrop).toHaveBeenLastCalledWith({ x: 110, y: 50, width: 180, height: 100 });
  });

  test('exports the requested dimensions as an image blob', async () => {
    const blob = await cropImage(harbourBefore.src, { x: 10, y: 20, width: 30, height: 40 });
    const bitmap = await createImageBitmap(blob);
    expect([blob.type, bitmap.width, bitmap.height]).toEqual(['image/png', 30, 40]);
    bitmap.close();
  });
});
