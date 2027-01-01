import {
  Checkbox,
  CheckboxGroup,
  RadioGroup,
  SegmentedControl,
  Slider,
  Switch,
  TextField,
  type TextFieldProps,
} from '@helico-tech/ui';
import { Histogram } from '@helico-tech/ui/chart';
import { beforeEach, describe, expect, test } from 'vitest';
import { commands, page, server } from 'vitest/browser';
import { packagedDesigns } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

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
  test('bars of a histogram with 2 pixels each are still there', async () => {
    const edges = Array.from({ length: 151 }, (_, index) => index);
    // The first one is high, so that there is ground above the others.
    const counts = edges.slice(1).map((edge) => (edge === 1 ? 40 : 20));
    await renderIn(
      design,
      <div style={{ width: 360 }}>
        <Histogram label="Lines" title="Minute" edges={edges} series={[{ id: 'a', label: 'Lines', counts }]} />
      </div>,
    );
    const bars = slots('histogram-bar').map((bar) => bar.getBoundingClientRect());
    const [from, to] = [bars[50]!, bars[100]!];
    expect(from.width).toBeLessThan(3);
    const plot = slot('chart-plot').getBoundingClientRect();
    const image = await screenshot(slot('chart-plot'));
    const area = [from.left - plot.left, from.top - plot.top + 4, to.left - from.left, from.height - 8] as const;
    const [left, top, width, height] = area.map(Math.round) as [number, number, number, number];
    const ground = mainColor(image, left, top - height / 2 - 8, width, height / 2).join(' ');
    const { data } = image.getImageData(left, top, width, height);
    let empty = 0;
    for (let index = 0; index < data.length; index += 4)
      if (data.slice(index, index + 3).join(' ') === ground) empty += 1;
    expect(empty / (width * height)).toBeLessThan(0.6);
  });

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
    const [frame, input] = [slot('field-frame'), slot('text-field-input')];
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

type SystemColor = 'Canvas' | 'CanvasText' | 'Highlight';

/** What a system colour is here, as the pixel that it gives. */
function systemColor(name: SystemColor): Pixel {
  const probe = document.createElement('i');
  probe.style.cssText = `forced-color-adjust: none; color: ${name}`;
  document.body.append(probe);
  const parts = getComputedStyle(probe).color.match(/\d+/g) ?? [];
  probe.remove();
  return parts.slice(0, 3).map(Number);
}

/** The system colour of each pixel of an element. The soft edge of a circle counts for the one that it is closest to. */
async function systemColors(element: HTMLElement): Promise<{ width: number; height: number; colors: SystemColor[] }> {
  const image = await screenshot(element);
  const { width, height, data } = image.getImageData(0, 0, image.canvas.width, image.canvas.height);
  const known = (['Canvas', 'CanvasText', 'Highlight'] as const).map((name) => ({ name, pixel: systemColor(name) }));
  const colors = Array.from({ length: width * height }, (_, index) => {
    const distances = known.map(({ pixel }) =>
      Math.hypot(...pixel.map((part, channel) => part - data[index * 4 + channel]!)),
    );
    return known[distances.indexOf(Math.min(...distances))]!.name;
  });
  return { width, height, colors };
}

/** Which part of the box of an element has one of these colours. */
async function share(element: HTMLElement, ...wanted: SystemColor[]): Promise<number> {
  const { colors } = await systemColors(element);
  return colors.filter((color) => wanted.includes(color)).length / colors.length;
}

/** The part of its box that a circle fills. */
const circle = Math.PI / 4;

const ports = [
  { value: 'north', label: 'North' },
  { value: 'south', label: 'South' },
];

/**
 * Forced colours take away every background, and with it a value that is only a background. Not in WebKit, which reports
 * the mode but paints the normal colours. In the other two the rules are the same, so one of them is enough.
 */
describe.runIf(server.browser === 'chromium').each(packagedDesigns)('forced colours in $id', (design) => {
  beforeEach(async () => {
    await commands.emulateMedia({ forcedColors: 'active' });
    expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    // Otherwise a test could not tell a value from its ground.
    expect(systemColor('CanvasText')).not.toEqual(systemColor('Canvas'));
  });

  test('show whether a switch is on by more than the place of its thumb', async () => {
    const screen = await renderIn(design, <Switch aria-label="Night" defaultChecked />);
    const thumb = slot('switch-thumb');
    const on = await share(thumb, 'CanvasText', 'Highlight');
    expect(on).toBeGreaterThanOrEqual(0.6 * circle);
    await screen.getByRole('switch').click();
    await expect.element(screen.getByRole('switch')).not.toBeChecked();
    expect(await share(thumb, 'CanvasText', 'Highlight')).toBeLessThan(on / 2);
  });

  test('show how full a slider is', async () => {
    await renderIn(
      design,
      <div style={{ width: 300 }}>
        <Slider aria-label="Load" defaultValue={60} />
      </div>,
    );
    const track = slot('slider-track');
    const [line, thumb] = [track.getBoundingClientRect(), slot('slider-thumb').getBoundingClientRect()];
    const { width, height, colors } = await systemColors(track);
    const row = Math.floor(height / 2) * width;
    const full = colors.slice(row, row + width).map((color) => color === 'CanvasText');
    const end = full.indexOf(false);
    expect(Math.abs(end - line.width * 0.6)).toBeLessThanOrEqual(thumb.width);
    // Behind the handle only the edges of the line are left.
    const rest = full.slice(Math.ceil(line.width * 0.6 + thumb.width));
    expect(rest.filter(Boolean).length).toBeLessThanOrEqual(4);
  });

  test.each([
    ['checkbox', 'checkbox-box', <CheckboxGroup key="" aria-label="Quay" items={ports} defaultValue={['north']} />],
    ['radio button', 'radio-dot', <RadioGroup key="" aria-label="Quay" items={ports} defaultValue="north" />],
  ])('show which %s is on', async (_, name, control) => {
    await renderIn(design, control);
    const [on, off] = slots(name);
    const filled = await share(on!, 'CanvasText');
    expect(filled).toBeGreaterThan(0.6 * circle);
    expect(await share(off!, 'CanvasText')).toBeLessThan(filled / 1.5);
    // The mark in it is not gone: without one, nothing here has the colour of the ground. A tick is a thin line.
    expect(await share(on!.firstElementChild as HTMLElement, 'Canvas')).toBeGreaterThan(0.03);
  });

  test('show a checkbox that is mixed as something else than on and off', async () => {
    await renderIn(
      design,
      <>
        <Checkbox aria-label="Off" />
        <Checkbox aria-label="Mixed" indeterminate />
        <Checkbox aria-label="On" defaultChecked />
      </>,
    );
    const [off, mixed, on] = slots('checkbox-box');
    const filled = await share(mixed!, 'CanvasText');
    expect(filled).toBeGreaterThan((await share(off!, 'CanvasText')) * 1.5);
    // A bar takes another part of the box than a tick.
    const [bar, tick] = [await share(mixed!, 'Canvas'), await share(on!, 'Canvas')];
    expect(bar).not.toBeCloseTo(tick, 3);
  });

  test('show the chosen segment', async () => {
    await renderIn(design, <SegmentedControl aria-label="Quay" items={ports} defaultValue="north" />);
    const [on, off] = slots('segment');
    const chosen = await share(on!, 'Highlight');
    expect(chosen).toBeGreaterThan(0.5);
    // The soft edges of the letters are close to it.
    expect(await share(off!, 'Highlight')).toBeLessThan(chosen / 4);
  });
});
