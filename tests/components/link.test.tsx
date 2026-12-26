import { Link } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('Link in $id', (design) => {
  test('says that it opens a new window', async () => {
    const screen = await renderIn(
      design,
      <Link href="#map" external>
        Map
      </Link>,
    );
    const link = screen.getByRole('link', { name: 'Map opens in a new window' });
    await expect.element(link).toHaveAttribute('target', '_blank');
    await expect.element(link).toHaveAttribute('rel', 'noreferrer');
  });

  test('is the element of a router, with the look and the ref', async () => {
    const [ref, onClick] = [vi.fn(), vi.fn((event: React.MouseEvent) => event.preventDefault())];
    const screen = await renderIn(
      design,
      <Link ref={ref} render={<a href="#router" data-router="" aria-label="Ships" />} onClick={onClick}>
        All
      </Link>,
    );
    await screen.getByRole('link', { name: 'Ships' }).click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(ref).toHaveBeenCalledWith(slot('link'));
    expect(slot('link').dataset['router']).toBe('');
  });
});
