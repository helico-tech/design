import { Separator } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, slot } from '../support/render';

describe.each(designs)('Separator in $id', (design) => {
  test('says which way it goes, and the word in it', async () => {
    const screen = await renderAgainIn(design, <Separator label="or" />);
    await expect.element(screen.getByRole('separator', { name: 'or' })).toBeVisible();
    await screen.rerender(<Separator orientation="vertical" />);
    expect(slot('separator').getAttribute('aria-orientation')).toBe('vertical');
  });
});
