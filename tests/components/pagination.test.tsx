import { Pagination } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, pressTab, renderIn, slot, slots } from '../support/render';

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
    // The words of the app do not stand in place of the arrow.
    expect(slots('pagination-step').map((step) => step.textContent)).toEqual(['', '']);
    expect(slots('pagination-step').every((step) => step.querySelector('svg'))).toBe(true);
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

  test('leads back from a page that is no longer there, and has one page when there is nothing', async () => {
    const onPageChange = vi.fn();
    const screen = await renderIn(design, <Pagination page={9} pageCount={3} onPageChange={onPageChange} />);
    await expect.element(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('aria-disabled', 'true');
    await screen.getByRole('button', { name: 'Previous page' }).click();
    expect(onPageChange).toHaveBeenCalledWith(3);
    await screen.unmount();
    for (const nothing of [{ total: 0, pageSize: 12 }, { pageCount: 0 }]) {
      // oxlint-disable-next-line no-await-in-loop -- One after the other: there is one page.
      const empty = await renderIn(design, <Pagination page={1} {...nothing} />);
      expect(numbers()).toEqual(['1']);
      expect(slot('pagination-summary').textContent).toBe('Page 1 of 1');
      expect(slots('pagination-step').map((step) => step.getAttribute('aria-disabled'))).toEqual(['true', 'true']);
      // oxlint-disable-next-line no-await-in-loop -- The same.
      await empty.unmount();
    }
  });

  test('works with the keyboard, and a press on a step that is off does nothing', async () => {
    const onPageChange = vi.fn();
    await renderIn(design, <Pagination page={1} pageCount={3} onPageChange={onPageChange} />);
    await pressTab();
    expect(document.activeElement).toBe(slots('pagination-step')[0]);
    await userEvent.keyboard('{Enter} ');
    expect(onPageChange).not.toHaveBeenCalled();
    await pressTab();
    await pressTab();
    await userEvent.keyboard('{Enter}');
    expect(onPageChange.mock.calls).toEqual([[2]]);
  });

  test('gives what an app sets to the right element, and begins at the right from right to left', async () => {
    const ref = vi.fn();
    const screen = await renderIn(
      design,
      <Pagination ref={ref} id="pages" aria-label="Stories" className="mine" page={2} total={25} pageSize={10} />,
      { direction: 'rtl', locale: 'ar-EG' },
    );
    const nav = screen.getByRole('navigation', { name: 'Stories' });
    await expect.element(nav).toHaveAttribute('id', 'pages');
    expect(slot('pagination').className).toBe('mine');
    expect(ref).toHaveBeenCalledWith(slot('pagination'));
    expect(numbers()).toEqual(['١', '٢', '٣']);
    const [previous, next] = slots('pagination-step').map((step) => step.getBoundingClientRect().left);
    expect(previous).toBeGreaterThan(next!);
  });

  test('gives the numbers back when there is room again', async () => {
    const screen = await renderIn(
      design,
      <div data-testid="around" style={{ inlineSize: 700 }}>
        <Pagination page={120_000} pageCount={1_240_000} onPageChange={() => undefined} />
      </div>,
      { locale: 'de-DE', strings: { pageOf: 'Seite {page} von {count}' } },
    );
    const around = screen.getByTestId('around').element() as HTMLElement;
    const collapsed = (): boolean => slot('pagination').hasAttribute('data-collapsed');
    await expect.poll(collapsed).toBe(false);
    around.style.inlineSize = '290px';
    await expect.poll(collapsed).toBe(true);
    // The words that are left fit.
    const summary = slot('pagination-summary');
    expect(summary.textContent).toBe('Seite 120.000 von 1.240.000');
    const { left, right } = around.getBoundingClientRect();
    for (const part of [summary, ...slots('pagination-step')]) {
      expect(part.getBoundingClientRect().left).toBeGreaterThanOrEqual(left - 1);
      expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(right + 1);
    }
    around.style.inlineSize = '700px';
    await expect.poll(collapsed).toBe(false);
  });

  test('has two steps without a last page', async () => {
    const screen = await renderIn(design, <Pagination page={3} hasNext={false} onPageChange={() => undefined} />);
    expect(isShown(screen.getByText('Page 3'))).toBe(true);
    await expect.element(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('leads on from a page before the first, and asks for no page without a size', async () => {
    const onPageChange = vi.fn();
    const screen = await renderIn(design, <Pagination page={-3} pageCount={3} onPageChange={onPageChange} />);
    await expect
      .element(screen.getByRole('button', { name: 'Previous page' }))
      .toHaveAttribute('aria-disabled', 'true');
    await screen.getByRole('button', { name: 'Next page' }).click();
    expect(onPageChange.mock.calls).toEqual([[1]]);
    await screen.unmount();
    await renderIn(design, <Pagination page={2} total={40} pageSize={0} hasNext />);
    expect(slot('pagination').textContent).not.toMatch(/NaN|Infinity|∞/);
    expect(numbers()).toEqual([]);
  });

  test('keeps the focus when the link of the app is a component', async () => {
    interface RouterLinkProps extends React.ComponentProps<'a'> {
      to: number;
      onGo: (to: number) => void;
    }
    function RouterLink({ to, onGo, onClick, children, ...props }: RouterLinkProps): React.ReactElement {
      const go = (event: React.MouseEvent<HTMLAnchorElement>): void => {
        onClick?.(event);
        event.preventDefault();
        onGo(to);
      };
      return (
        <a {...props} href={`#p${to}`} onClick={go}>
          {children}
        </a>
      );
    }
    function Routed(): React.ReactElement {
      const [page, setPage] = React.useState(1);
      return <Pagination page={page} pageCount={2} renderLink={(to) => <RouterLink to={to} onGo={setPage} />} />;
    }
    const screen = await renderIn(design, <Routed />);
    await screen.getByRole('link', { name: 'Next page' }).click();
    const next = screen.getByRole('link', { name: 'Next page' });
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    await expect.element(next).toHaveFocus();
  });
});
