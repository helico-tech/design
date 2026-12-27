import { Image } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, settle, slot, slots } from '../support/render';
import { takeConsoleMessages } from '../support/setup';

const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"/>')}`;
const size = { width: 1600, height: 900 };
const height = (): number => Math.round(slot('image-frame').getBoundingClientRect().height);
const inWidth = (child: React.ReactElement): React.ReactElement => <div style={{ inlineSize: 320 }}>{child}</div>;

describe.each(designs)('Image in $id', (design) => {
  test('has its place before it is there, and keeps it when it does not come', async () => {
    const onLoad = vi.fn();
    const screen = await renderIn(design, inWidth(<Image src={picture} alt="A ferry" onLoad={onLoad} {...size} />));
    const wanted = height();
    expect(Math.abs(wanted - 180)).toBeLessThanOrEqual(2);
    await expect.poll(() => onLoad.mock.calls.length).toBe(1);
    expect(slot('image').hasAttribute('data-loading')).toBe(false);
    await expect.element(screen.getByRole('img', { name: 'A ferry' })).toBeVisible();
    await screen.unmount();

    await renderIn(design, inWidth(<Image src="data:image/png,broken" alt="A ferry" {...size} />));
    await expect.poll(() => slot('image').hasAttribute('data-empty')).toBe(true);
    expect(height()).toBe(wanted);
    expect(slot('image-fallback').textContent).toBe('A ferry');
    takeConsoleMessages();
  });

  test('gives the app the picture that is in the page, and starts again with another one', async () => {
    const ref = React.createRef<HTMLImageElement>();
    const onError = vi.fn();
    let show = (_src: string | null): void => undefined;
    function Page(): React.ReactElement {
      const [src, setSrc] = React.useState<string | null>(null);
      show = setSrc;
      return inWidth(<Image ref={ref} src={src} alt="A ferry" onError={onError} {...size} />);
    }
    await renderIn(design, <Page />);
    expect(ref.current).toBeNull();
    show(picture);
    await expect.poll(() => ref.current?.src).toBe(picture);
    expect(ref.current).toBe(document.querySelector('img'));
    expect(slot('image').hasAttribute('data-empty')).toBe(false);
    show('data:image/png,broken');
    await expect.poll(() => onError.mock.calls.length).toBe(1);
    await expect.poll(() => ref.current).toBeNull();
    show(picture);
    await expect.poll(() => ref.current?.src).toBe(picture);
    takeConsoleMessages();
  });

  test('takes another shape, and gives the rest to the picture', async () => {
    await renderIn(
      design,
      inWidth(
        <Image
          src={picture}
          srcSet={`${picture} 2x`}
          sizes="50vw"
          alt="A ferry"
          ratio={2}
          fit="contain"
          flush
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          id="ferry"
          className="mine"
          {...size}
        />,
      ),
    );
    expect(Math.abs(height() - 160)).toBeLessThanOrEqual(2);
    const image = slot('image-picture') as HTMLImageElement;
    expect(getComputedStyle(image).objectFit).toBe('contain');
    expect(slot('image').dataset).toMatchObject({ fit: 'contain', flush: '' });
    expect(image.srcset).toContain('2x');
    expect([image.id, image.className, image.sizes, image.loading, image.decoding]).toEqual([
      'ferry',
      'mine',
      '50vw',
      'eager',
      'sync',
    ]);
    expect(image.getAttribute('fetchpriority')).toBe('high');
    expect([image.getAttribute('width'), image.getAttribute('height')]).toEqual(['1600', '900']);
  });

  test('shows the beginning of long words when there is no picture', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 140 }}>
        <Image src={null} alt={'Donaudampfschifffahrtsgesellschaftsgebäude am Hafen. '.repeat(4)} {...size} />
      </div>,
    );
    const [frame, fallback] = [slot('image-frame'), slot('image-fallback')].map((part) => part.getBoundingClientRect());
    expect(fallback!.height).toBeLessThanOrEqual(frame!.height + 1);
    const icon = slot('image-fallback').querySelector('[data-slot="icon"]')!.getBoundingClientRect();
    expect(icon.top).toBeGreaterThanOrEqual(frame!.top - 1);
    expect(slot('image-fallback').scrollWidth).toBeLessThanOrEqual(slot('image-fallback').clientWidth + 1);
  });

  test('is a figure with its words when it has some, and shows when there is none', async () => {
    const screen = await renderIn(design, inWidth(<Image src={null} alt="" caption="Off Skarholm" {...size} />));
    await expect.element(screen.getByRole('figure').getByText('Off Skarholm')).toBeVisible();
    expect(slots('image-picture')).toHaveLength(0);
    expect(slot('image-fallback').textContent).toBe('This picture could not be loaded');
  });

  test('is not loading when the browser has it already', async () => {
    // From a server it can be there before React is.
    const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    const wide = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(160);
    // One that never says that it is there: that was before anybody listened.
    const silent = (event: Event): void => event.stopImmediatePropagation();
    document.addEventListener('load', silent, { capture: true });
    await renderIn(design, inWidth(<Image src={picture} alt="A ferry" {...size} />));
    await settle();
    expect(slot('image').hasAttribute('data-loading')).toBe(false);
    document.removeEventListener('load', silent, { capture: true });
    complete.mockRestore();
    wide.mockRestore();
  });

  test('has whole lines of words in a small place', async () => {
    const alt =
      'The Meridiaan leaves the harbour in the first light of a winter morning, with ice on her deck and gulls';
    await renderIn(
      design,
      <div style={{ inlineSize: 176 }}>
        <Image src={null} alt={alt} width={1600} height={900} />
      </div>,
    );
    const words = [...slot('image-fallback').children].find((part) => part.textContent === alt)!;
    const [box, text] = [slot('image-frame'), words].map((part) => part.getBoundingClientRect());
    expect([text!.top >= box!.top, text!.bottom <= box!.bottom]).toEqual([true, true]);
    const { lineHeight, paddingBlockStart, paddingBlockEnd } = getComputedStyle(words);
    const [line = 0, ...paddings] = [lineHeight, paddingBlockStart, paddingBlockEnd].map(Number.parseFloat);
    const lines = (text!.height - paddings.reduce((sum, one) => sum + one, 0)) / line;
    if (packagedDesigns.includes(design)) expect(lines).toBeCloseTo(Math.round(lines), 1);
  });
});
