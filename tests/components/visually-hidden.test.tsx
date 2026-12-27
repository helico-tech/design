import { VisuallyHidden } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('VisuallyHidden in $id', (design) => {
  test('takes no room and is still heard', async () => {
    const screen = await renderIn(
      design,
      <button type="button">
        12<VisuallyHidden> minutes late</VisuallyHidden>
      </button>,
    );
    await expect.element(screen.getByRole('button', { name: '12 minutes late' })).toBeVisible();
    expect(getComputedStyle(slot('visually-hidden')).clipPath).toBe('inset(50%)');
  });
});
