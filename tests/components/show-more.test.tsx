import { Button, Prose, ShowMore } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, pressTab, renderAgainIn, renderIn, settleSize, slot } from '../support/render';

describe.each(designs)('ShowMore in $id', (design) => {
  test('keeps focus on the control when closing a list with the keyboard', async () => {
    const screen = await renderIn(
      design,
      <ShowMore count={1}>
        <Button>First crossing</Button>
        <Button>Second crossing</Button>
      </ShowMore>,
      { direction: 'rtl' },
    );
    await screen.getByRole('button', { name: 'Show more' }).click();
    await expect.element(screen.getByRole('button', { name: 'Second crossing' })).toBeVisible();
    const toggle = screen.getByRole('button', { name: 'Show less' });
    await expect.element(toggle).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('button', { name: 'Show more' })).toHaveFocus();
    const second = screen.getByRole('button', { name: 'Second crossing' });
    await expect.poll(() => second.query() !== null && isShown(second)).toBe(false);
  });

  test.each([{ lines: 2 }, { maxHeight: 52 }])(
    'keeps visible rich links in the tab order but skips clipped links (%j)',
    async (limit) => {
      await page.viewport(320, 620);
      const screen = await renderIn(
        design,
        <>
          <ShowMore {...limit}>
            <Prose>
              <p>
                <a href="#port">Port map</a>
              </p>
              <p>{'Passengers wait on the second ramp by the ticket booth. '.repeat(5)}</p>
              <p>
                <a href="#ramp">North ramp</a>
              </p>
              <details>
                <summary>More about the ramp</summary>The lower gate closes at six.
              </details>
            </Prose>
          </ShowMore>
          <Button>Next</Button>
        </>,
      );
      const first = screen.getByRole('link', { name: 'Port map' });
      await expect.element(first).toBeVisible();
      (first.element() as HTMLElement).focus();
      await expect.element(first).toHaveFocus();
      await pressTab();
      const toggle = screen.getByRole('button', { name: 'Show more' });
      await expect.element(toggle).toHaveFocus();
      await pressTab();
      await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
      await toggle.click();
      const second = screen.getByRole('link', { name: 'North ramp' });
      await expect.element(second).toBeVisible();
      (first.element() as HTMLElement).focus();
      await pressTab();
      await expect.element(second).toHaveFocus();
    },
  );

  test('lets the browser reveal clipped words and respects a controlled open value at 320px', async () => {
    await page.viewport(320, 620);
    const onOpenChange = vi.fn();
    const note = 'Take the second ramp to the north pier and wait beside the ticket booth. '.repeat(5);
    const example = (open: boolean): React.ReactElement => (
      <ShowMore lines={2} open={open} onOpenChange={onOpenChange}>
        {note}
      </ShowMore>
    );
    const screen = await renderAgainIn(design, example(false));
    await settleSize();
    if ('onbeforematch' in window) {
      expect(slot('show-more-panel').getAttribute('hidden')).toBe('until-found');
      slot('show-more-panel').dispatchEvent(new Event('beforematch', { bubbles: true }));
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
    }
    await screen.getByRole('button', { name: 'Show more' }).click();
    await expect.element(screen.getByRole('button', { name: 'Show more' })).toHaveAttribute('aria-expanded', 'false');
    await screen.rerender(example(true));
    await expect.element(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
    expect(slot('show-more').scrollWidth).toBeLessThanOrEqual(320);
  });
});
