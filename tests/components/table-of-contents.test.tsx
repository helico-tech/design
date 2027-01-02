import { TableOfContents } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, settleSize, slot } from '../support/render';

function Article({ late, activeId }: { late?: boolean; activeId?: string }): React.ReactElement {
  const content = React.useRef<HTMLElement>(null);
  return (
    <>
      <TableOfContents content={content} activeId={activeId} />
      <article ref={content} style={{ height: 180, overflowY: 'auto' }}>
        <h2 id="toc-test-first">First crossing</h2>
        <div style={{ height: 230 }} />
        <h3 id="toc-test-second">Second crossing</h3>
        <div style={{ height: 90 }} />
        {late ? <h2 id="toc-test-late">Late crossing</h2> : null}
      </article>
    </>
  );
}

describe.each(designs)('TableOfContents in $id', (design) => {
  test('tracks scroll margins and selects a clicked heading even near the end', async () => {
    const old = location.href;
    const ids = ['toc-margin-first', 'toc-margin-second', 'toc-margin-third', 'toc-margin-last'];
    try {
      const screen = await renderAgainIn(
        design,
        <>
          <TableOfContents items={ids.map((id) => ({ id, label: id }))} />
          <article style={{ height: 180, overflowY: 'auto' }}>
            {ids.map((id, i) => (
              <section key={id} style={{ height: i < 2 ? 260 : 40 }}>
                <h2 id={id} style={{ margin: 0, scrollMarginTop: 64 }}>
                  {id}
                </h2>
              </section>
            ))}
          </article>
        </>,
      );
      const second = screen.getByRole('link', { name: ids[1] });
      document.querySelector('article')!.scrollTop = 260 - 64;
      await expect.element(second).toHaveAttribute('aria-current', 'location');
      const third = screen.getByRole('link', { name: ids[2] });
      await third.click();
      await settleSize();
      await expect.element(third).toHaveAttribute('aria-current', 'location');
    } finally {
      history.replaceState(null, '', old);
    }
  });
  test('tracks headings added later, includes the last near the bottom, and preserves fragment navigation', async () => {
    await page.viewport(320, 600);
    const old = location.href;
    const screen = await renderAgainIn(design, <Article />, { direction: 'rtl' });
    const first = screen.getByRole('link', { name: 'First crossing' });
    await expect.element(first).toHaveAttribute('aria-current', 'location');
    await screen.rerender(<Article late />);
    const late = screen.getByRole('link', { name: 'Late crossing' });
    await expect.element(late).toBeVisible();
    (late.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(location.hash).toBe('#toc-test-late');
    await expect.element(late).toHaveAttribute('aria-current', 'location');
    await screen.rerender(<Article late activeId="toc-test-first" />);
    await expect.element(first).toHaveAttribute('aria-current', 'location');
    expect(slot('table-of-contents').scrollWidth).toBeLessThanOrEqual(320);
    history.replaceState(null, '', old);
  });
});
