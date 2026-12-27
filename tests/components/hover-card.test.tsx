import { HoverCard, Link } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

describe.each(designs)('HoverCard in $id', (design) => {
  test('comes under the pointer, and the link stays a link', async () => {
    const screen = await renderIn(
      design,
      <HoverCard delay={0} trigger={<Link href="#ines">Ines</Link>}>
        Captain since 2019
      </HoverCard>,
    );
    const link = screen.getByRole('link', { name: 'Ines' });
    expect(link.element().getAttribute('href')).toBe('#ines');
    await link.hover();
    await expect.element(page.getByText('Captain since 2019')).toBeVisible();
    await page.elementLocator(document.body).hover({ position: { x: 1, y: innerHeight - 2 }, force: true });
    await expect.poll(() => slots('hover-card').length).toBe(0);
  });
});
