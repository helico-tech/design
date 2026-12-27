import { HoverCard, Link } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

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

  test('waits as long as the app says, and stays while the pointer is in it', async () => {
    const screen = await renderAgainIn(
      design,
      <HoverCard delay={60_000} trigger={<Link href="#ines">Ines</Link>}>
        Captain since 2019
      </HoverCard>,
    );
    await screen.getByRole('link', { name: 'Ines' }).hover();
    await settle(900);
    expect(slots('hover-card')).toHaveLength(0);
    await screen.unmount();

    await renderIn(
      design,
      <HoverCard delay={0} trigger={<Link href="#ines">Ines</Link>}>
        <Link href="#ship">Meridiaan</Link>
      </HoverCard>,
    );
    await page.getByRole('link', { name: 'Ines' }).hover();
    await expect.poll(() => slots('hover-card').length).toBe(1);
    await page.getByRole('link', { name: 'Meridiaan' }).hover();
    // Longer than it waits after the pointer has left.
    await settle(600);
    expect(slots('hover-card')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('hover-card').length).toBe(0);
  });

  test('opens with the focus of the keyboard too, and does not take it', async () => {
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <HoverCard delay={0} trigger={<Link href="#ines">Ines</Link>} onOpenChange={onOpenChange}>
        Captain since 2019
      </HoverCard>,
    );
    await pressTab();
    await expect.poll(() => slots('hover-card').length).toBe(1);
    await expect.element(screen.getByRole('link', { name: 'Ines' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  test('passes on side, align and open, and what the link has', async () => {
    const [ref, onClick] = [vi.fn(), vi.fn((event: React.MouseEvent) => event.preventDefault())];
    const example = (open: boolean): React.ReactElement => (
      <HoverCard
        open={open}
        side="top"
        align="end"
        trigger={
          <Link
            ref={ref}
            href="#ines"
            appearance="quiet"
            onClick={onClick}
            style={{ display: 'inline-block', margin: 300 }}
          >
            Ines
          </Link>
        }
      >
        Captain
      </HoverCard>
    );
    const screen = await renderAgainIn(design, example(true));
    await expect.poll(() => slots('hover-card').length).toBe(1);
    await expect.poll(() => slot('hover-card').dataset).toMatchObject({ side: 'top', align: 'end' });
    expect(slot('link').dataset['appearance']).toBe('quiet');
    expect(ref).toHaveBeenCalledWith(slot('link'));
    slot('link').click();
    expect(onClick).toHaveBeenCalledTimes(1);
    await screen.rerender(example(false));
    await expect.poll(() => slots('hover-card').length).toBe(0);
  });

  test('stays inside a small window with a long text, which scrolls', async () => {
    await page.viewport(320, 300);
    await renderIn(
      design,
      <HoverCard defaultOpen trigger={<Link href="#ines">Ines</Link>}>
        {Array.from({ length: 40 }, (_, index) => (
          <p key={index}>Donaudampfschifffahrtsgesellschaftskapitänsmütze {index}</p>
        ))}
      </HoverCard>,
    );
    await expect.poll(() => slots('hover-card').length).toBe(1);
    await expect.poll(() => slot('hover-card').getBoundingClientRect().bottom).toBeLessThanOrEqual(300);
    const [card, body] = [slot('hover-card').getBoundingClientRect(), slot('hover-card-body')];
    expect([card.left >= 0, card.top >= 0, card.right <= 320]).toEqual([true, true, true]);
    expect(body.getBoundingClientRect().bottom).toBeLessThanOrEqual(card.bottom + 1);
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth + 1);
  });
});
