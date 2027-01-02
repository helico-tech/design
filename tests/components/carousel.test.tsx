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
