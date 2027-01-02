import { Button, Carousel, CarouselItem } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('Carousel in $id', (design) => {
  test('only visible slides are focusable; next stays focused at the end', async () => {
    const onIndexChange = vi.fn();
    const screen = await renderIn(
      design,
      <Carousel label="Quays" controls="both" onIndexChange={onIndexChange}>
        <CarouselItem>
          <Button>One</Button>
        </CarouselItem>
        <CarouselItem>
          <Button>Two</Button>
        </CarouselItem>
        <CarouselItem>
          <Button>Three</Button>
        </CarouselItem>
      </Carousel>,
    );
    const carousel = slot('carousel');
    expect(carousel.querySelector('output')?.offsetParent).toBe(carousel);
    await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([false, true, true]);
    const next = screen.getByRole('button', { name: 'Next slide' });
    (next.element() as HTMLElement).focus();
    await userEvent.keyboard(' ');
    await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([true, false, true]);
    await userEvent.keyboard(' ');
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    await expect.element(next).toHaveFocus();
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  test.each([
    { orientation: 'horizontal', direction: 'ltr', key: 'ArrowRight' },
    { orientation: 'horizontal', direction: 'rtl', key: 'ArrowLeft' },
    { orientation: 'vertical', direction: 'ltr', key: 'ArrowDown' },
  ] as const)(
    'starts at slide one inside a padded border ($orientation, $direction)',
    async ({ orientation, direction, key }) => {
      const changed = vi.fn();
      await renderIn(
        design,
        <>
          <style>{`
          [data-slot="carousel-viewport"] {
            box-sizing: content-box;
            inline-size: 120px;
            block-size: 120px;
            padding: 8px;
            ${orientation === 'vertical' ? 'border-block-start' : 'border-inline-start'}: 64px solid;
          }
        `}</style>
          <Carousel label="Quays" itemsPerView={2} orientation={orientation} controls="none" onIndexChange={changed}>
            {['One', 'Two', 'Three', 'Four'].map((name) => (
              <CarouselItem key={name}>{name}</CarouselItem>
            ))}
          </Carousel>
        </>,
        { direction },
      );
      const viewport = slot('carousel-viewport');
      await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([false, false, true, true]);
      expect(changed).not.toHaveBeenCalled();
      viewport.focus();
      await userEvent.keyboard(`{${key}}`);
      await expect.poll(() => changed.mock.lastCall?.[0]).toBe(1);
      await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([true, false, false, true]);
      await userEvent.keyboard('{End}');
      await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([true, true, false, false]);
      await userEvent.keyboard('{Home}');
      await expect.poll(() => slots('carousel-slide').map((one) => one.inert)).toEqual([false, false, true, true]);
    },
  );

  test('marks more slides at the vertical ends, independently of reading direction', async () => {
    await renderIn(
      design,
      <Carousel label="Quays" orientation="vertical" controls="none">
        <CarouselItem>One</CarouselItem>
        <CarouselItem>Two</CarouselItem>
        <CarouselItem>Three</CarouselItem>
      </Carousel>,
      { direction: 'rtl' },
    );
    const viewport = slot('carousel-viewport');
    const marks = () => ['start', 'end'].map((end) => viewport.hasAttribute(`data-overflow-${end}`));
    await expect.poll(marks).toEqual([false, true]);
    viewport.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(marks).toEqual([true, true]);
    await userEvent.keyboard('{End}');
    await expect.poll(marks).toEqual([true, false]);
  });

  test('moves in the reading direction and wraps only when asked', async () => {
    const show = vi.fn();
    await renderIn(
      design,
      <Carousel label="Quays" controls="none" loop onIndexChange={show}>
        <CarouselItem>One</CarouselItem>
        <CarouselItem>Two</CarouselItem>
      </Carousel>,
      { direction: 'rtl' },
    );
    slot('carousel-viewport').focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => show.mock.lastCall?.[0]).toBe(1);
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => show.mock.lastCall?.[0]).toBe(0);
  });
});
