import { page } from 'vitest/browser';

/** What a browser paints for an element, as red, green, blue and alpha of each pixel. */
export async function pixels(element: HTMLElement): Promise<Uint8ClampedArray> {
  const png = await page.screenshot({ element, save: false });
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, image.width, image.height).data;
}

/** How many pixels have another colour. Soft edges of letters that moved less than a pixel do not count. */
export function difference(one: Uint8ClampedArray, other: Uint8ClampedArray): number {
  if (one.length !== other.length) return Infinity;
  let count = 0;
  for (let index = 0; index < one.length; index += 4) {
    // Of all three colours: the one of a choice can have as much red as the ground.
    if ([0, 1, 2].some((color) => Math.abs(one[index + color]! - other[index + color]!) > 60)) count += 1;
  }
  return count;
}
