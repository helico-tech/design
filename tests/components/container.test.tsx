import { Container } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('Container in $id', (design) => {
  test('stands in the middle, and can be another element', async () => {
    const screen = await renderIn(
      design,
      <Container width="form" render={<section aria-label="Ship" />}>
        Meridiaan
      </Container>,
    );
    await expect.element(screen.getByRole('region', { name: 'Ship' })).toBeVisible();
    const { left, right } = slot('container').getBoundingClientRect();
    const { left: start, right: end } = slot('container').parentElement!.getBoundingClientRect();
    expect(Math.abs(left - start - (end - right))).toBeLessThanOrEqual(1);
  });

  test.each(['page', 'prose', 'form', 'wide', 'full'] as const)('%s is never wider than a phone', async (width) => {
    const ref = vi.fn();
    await renderIn(
      design,
      <div style={{ inlineSize: 320 }}>
        <Container width={width} padding="lg" ref={ref} id="ship">
          Meridiaan
        </Container>
      </div>,
    );
    const container = slot('container');
    expect(ref).toHaveBeenCalledWith(container);
    expect(container.id).toBe('ship');
    expect(container.dataset).toMatchObject({ width, padding: 'lg' });
    expect(container.getBoundingClientRect().width).toBeLessThanOrEqual(320);
  });
});
