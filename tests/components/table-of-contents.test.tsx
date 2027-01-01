import { TableOfContents } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, slot } from '../support/render';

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
