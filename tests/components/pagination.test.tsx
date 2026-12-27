import { Pagination } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { isShown, renderIn, slot, slots } from '../support/render';

function Pages({ count = 20 }: { count?: number }): React.ReactElement {
  const [page, setPage] = React.useState(1);
  return <Pagination page={page} pageCount={count} onPageChange={setPage} />;
}
const numbers = (): (string | null)[] => slots('pagination-page').map((page) => page.textContent);

describe.each(designs)('Pagination in $id', (design) => {
  test('goes through the pages, and the focus stays at the end', async () => {
    const screen = await renderIn(design, <Pages count={3} />);
    const next = screen.getByRole('button', { name: 'Next page' });
    await next.click();
    await expect.element(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await next.click();
    await expect.element(screen.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'page');
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    await expect.element(next).toHaveFocus();
    expect(numbers()).toEqual(['1', '2', '3']);
  });

  test('is made of links when a page has an address', async () => {
    const onPageChange = vi.fn();
    const screen = await renderIn(
      design,
      <Pagination page={2} total={60} pageSize={12} getHref={(page) => `#p${page}`} onPageChange={onPageChange} />,
    );
    await expect.element(screen.getByRole('link', { name: 'Next page' })).toHaveAttribute('href', '#p3');
    await screen.getByRole('link', { name: 'Page 5' }).click();
    expect(onPageChange).toHaveBeenCalledWith(5);
    expect(slots('pagination-page')).toHaveLength(5);
  });

  test('keeps the focus with the links of a router too', async () => {
    function Routed(): React.ReactElement {
      const [page, setPage] = React.useState(1);
      const go =
        (to: number) =>
        (event: React.MouseEvent): void => {
          event.preventDefault();
          setPage(to);
        };
      return (
        <Pagination
          page={page}
          pageCount={2}
          renderLink={(to) => (
            <a href={`#p${to}`} onClick={go(to)}>
              {to}
            </a>
          )}
        />
      );
    }
    const screen = await renderIn(design, <Routed />);
    await screen.getByRole('link', { name: 'Next page' }).click();
    const next = screen.getByRole('link', { name: 'Next page' });
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    await expect.element(next).toHaveFocus();
  });

  test('says where people are when there is no room, or nobody knows the last page', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 60 }}>
        <Pages />
      </div>,
    );
    await expect.poll(() => slot('pagination').hasAttribute('data-collapsed')).toBe(true);
    expect(slot('pagination-summary').textContent).toBe('Page 1 of 20');
    expect(slots('pagination-page').some((page) => page.checkVisibility())).toBe(false);
  });

  test('has two steps without a last page', async () => {
    const screen = await renderIn(design, <Pagination page={3} hasNext={false} onPageChange={() => undefined} />);
    expect(isShown(screen.getByText('Page 3'))).toBe(true);
    await expect.element(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('aria-disabled', 'true');
  });
});
