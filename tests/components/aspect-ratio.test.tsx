import { AspectRatio } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('AspectRatio in $id', (design) => {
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
