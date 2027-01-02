import { Button, Prose, ShowMore } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, pressTab, renderAgainIn, renderIn, settleSize, slot } from '../support/render';

describe.each(designs)('ShowMore in $id', (design) => {
  test('puts opened plain text before the focused Show less button', async () => {
    const words = 'Sundholm is across the sound. '.repeat(16);
    const screen = await renderIn(design, <ShowMore lines={1}>{words}</ShowMore>);
    const more = screen.getByRole('button', { name: 'Show more' });
    (more.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    const less = screen.getByRole('button', { name: 'Show less' });
    await expect.element(less).toHaveFocus();
    const text = slot('show-more-panel');
    expect(text.compareDocumentPosition(less.element()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(text.getBoundingClientRect().bottom).toBeLessThanOrEqual(less.element().getBoundingClientRect().top + 1);
    await userEvent.keyboard('{Enter}');
    await expect.element(more).toHaveFocus();
  });

  test.each([20, 40])('fits whole rich lines independently of the preview line height (%i px)', async (lineHeight) => {
    await renderIn(
      design,
      <div style={{ width: 260 }}>
        <ShowMore lines={2}>
          <p style={{ margin: 0, fontFamily: 'monospace', fontSize: lineHeight * 0.65, lineHeight: `${lineHeight}px` }}>
            First line
            <br />
            Second line
            <br />
            Third line
          </p>
        </ShowMore>
      </div>,
    );
    const preview = slot('show-more-preview');
    const words = preview.querySelector('p')!;
    const range = document.createRange();
    const textBounds = (index: number): DOMRect => {
      range.selectNode(words.childNodes[index]!);
      return range.getBoundingClientRect();
    };
    await expect.poll(() => preview.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(textBounds(2).bottom - 0.5);
    expect(preview.getBoundingClientRect().bottom).toBeLessThanOrEqual(textBounds(4).top + 0.5);
  });
  test.each(['Short', <p key="short">Short</p>])(
    'omits the toggle when initially open and nothing is clipped (%s)',
    async (children) => {
      const screen = await renderIn(
        design,
        <ShowMore defaultOpen maxHeight={96}>
          {children}
        </ShowMore>,
      );
      await settleSize();
      expect(screen.getByRole('button', { name: 'Show less' }).query()).toBeNull();
      const preview = slot('show-more-preview');
      expect(preview.firstChild?.textContent).toBe('Short');
      expect(preview.getBoundingClientRect().height).toBeGreaterThan(0);
    },
  );

  test('keeps the collapse control in view after removing a long expansion above it', async () => {
    await page.viewport(520, 600);
    const screen = await renderIn(
      design,
      <div style={{ height: 450, overflow: 'auto', overflowAnchor: 'none' }}>
        <div style={{ height: 400 }} />
        <ShowMore defaultOpen maxHeight={80}>
          <div style={{ height: 2100 }}>Long notes</div>
        </ShowMore>
        <div style={{ height: 900 }} />
      </div>,
    );
    const trigger = screen.getByRole('button', { name: 'Show less' }).element();
    await expect.poll(() => trigger.getClientRects().length).toBeGreaterThan(0);
    (trigger as HTMLElement).focus();
    trigger.scrollIntoView({ block: 'center' });
    const before = trigger.getBoundingClientRect().top;
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => trigger.getBoundingClientRect().top).toBeCloseTo(before, 0);
  });

  test('keeps the final uppercase letter that fits the preview', async () => {
    const note = 'A'.repeat(100);
    await renderIn(
      design,
      <div style={{ width: '50ch', fontFamily: 'monospace' }}>
        <ShowMore lines={1}>{note}</ShowMore>
      </div>,
    );
    const preview = slot('show-more-preview');
    const words = slot('show-more-measure').firstChild!;
    const range = document.createRange();
    range.setStart(words, 0);
    range.setEnd(words, 1);
    const top = range.getBoundingClientRect().top;
    const fits = Array.from({ length: note.length }).findIndex((_, i) => {
      range.setStart(words, i);
      range.setEnd(words, i + 1);
      return range.getBoundingClientRect().top > top + 1;
    });
    expect(fits).toBeGreaterThan(0);
    await expect.poll(() => preview.firstChild?.textContent?.length).toBe(fits);
  });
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
