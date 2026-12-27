import { Container } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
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
});
