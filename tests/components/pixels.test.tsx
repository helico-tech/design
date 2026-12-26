import { TextField, type TextFieldProps } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { packagedDesigns } from '../support/designs';
import { renderIn, slot } from '../support/render';

/**
 * What a browser paints and not what it says that it paints. `getComputedStyle` gives the right answer for rules that
 * Firefox then ignores, so this file also runs in Firefox. Put a test here only when another one cannot see the defect.
 */

type Pixel = readonly number[];

/** The colour that most pixels of an area have, so that the soft edges of a letter do not count. */
function mainColor(image: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): Pixel {
  const { data } = image.getImageData(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  const counts = new Map<string, number>();
  for (let index = 0; index < data.length; index += 4) {
    const color = data.slice(index, index + 3).join(' ');
    counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  const [most] = [...counts].toSorted(([, a], [, b]) => b - a);
  return most?.[0].split(' ').map(Number) ?? [];
}

async function screenshot(element: HTMLElement): Promise<CanvasRenderingContext2D> {
  const png = await page.screenshot({ element, save: false });
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const context = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('No canvas.');
  context.drawImage(image, 0, 0);
  return context as unknown as CanvasRenderingContext2D;
}

describe.each(packagedDesigns)('$id', (design) => {
  test.each<{ name: string; props: TextFieldProps; scheme?: 'dark' | 'light' }>([
    { name: 'a field', props: {} },
    { name: 'a search', props: { type: 'search' } },
    { name: 'a disabled field', props: { disabled: true } },
    { name: 'a field in the dark', props: {}, scheme: 'dark' },
  ])('paints the placeholder of $name in its own colour', async ({ props, scheme = 'light' }) => {
    // Letters that fill their whole box.
    await renderIn(design, <TextField aria-label="Ship" placeholder="██████" style={{ width: 300 }} {...props} />, {
      scheme,
    });
    const [frame, input] = [slot('text-field'), slot('text-field-input')];
    const swatch = document.createElement('i');
    swatch.style.cssText = 'position: absolute; inset-block: 0; right: 40px; width: 40px';
    // What the design asks for, on the same ground. Not the colour that the input reports: without our rule that is the
    // grey of the browser, and then it would be right about itself.
    swatch.style.background = getComputedStyle(input).getPropertyValue('--ui-color-text-placeholder');
    frame.append(swatch);

    const [outside, inside, painted] = [frame, input, swatch].map((element) => element.getBoundingClientRect());
    const middle = outside!.height / 2 - 2;
    const start = inside!.left - outside!.left + Number.parseFloat(getComputedStyle(input).paddingLeft);
    const image = await screenshot(frame);
    const wanted = mainColor(image, painted!.left - outside!.left + 10, middle, 20, 4);
    const ground = mainColor(image, painted!.left - outside!.left - 30, middle, 20, 4);
    const found = mainColor(image, start + 4, middle, 20, 4);

    expect(wanted).not.toEqual(ground);
    // Two of 255 steps are rounding, and nobody sees them.
    const difference = Math.max(...found.map((part, index) => Math.abs(part - wanted[index]!)));
    expect(difference, `painted rgb(${found.join(' ')}), wanted rgb(${wanted.join(' ')})`).toBeLessThanOrEqual(2);
  });
});
