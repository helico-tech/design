import { AspectRatio } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('AspectRatio in $id', (design) => {
  test('keeps its shape with words in it, and with a number that is none', async () => {
    const ref = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ inlineSize: 320 }}>
        <AspectRatio ratio={4} ref={ref} id="map" className="mine">
          Map
        </AspectRatio>
      </div>,
    );
    expect(ref).toHaveBeenCalledWith(slot('aspect-ratio'));
    expect([slot('aspect-ratio').id, slot('aspect-ratio').className]).toEqual(['map', 'mine']);
    expect(Math.round(slot('aspect-ratio').getBoundingClientRect().height)).toBe(80);
    const words = document.createRange();
    words.selectNodeContents(slot('aspect-ratio').lastChild!);
    expect(words.getBoundingClientRect().top - slot('aspect-ratio').getBoundingClientRect().top).toBeLessThan(12);
    await screen.unmount();
    await renderIn(
      design,
      <div style={{ inlineSize: 200 }}>
        <AspectRatio ratio={Number.NaN} />
      </div>,
    );
    expect(Math.round(slot('aspect-ratio').getBoundingClientRect().height)).toBe(200);
  });

  test('keeps its shape without a style, and what is in it fills it', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 320 }}>
        <AspectRatio ratio={16 / 9}>
          <div data-testid="map">Map</div>
        </AspectRatio>
      </div>,
    );
    expect(slot('aspect-ratio').getAttribute('style')).toBeNull();
    const inside = slot('aspect-ratio').lastElementChild!.getBoundingClientRect();
    expect(Math.round(inside.width)).toBe(320);
    expect(Math.abs(inside.height - 180)).toBeLessThanOrEqual(1);
  });
});
