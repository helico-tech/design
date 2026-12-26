import { Link } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';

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

  test('leaves no gap before the full stop after it', async () => {
    const screen = await renderIn(
      design,
      <p>
        Look at the{' '}
        <Link href="#map" external>
          map
        </Link>
        <span>.</span>
      </p>,
    );
    const gap = screen.getByText('.', { exact: true }).element().getBoundingClientRect().left;
    expect(gap - slot('link-icon').getBoundingClientRect().right).toBeLessThan(1);
  });

  test('gives on what an app adds, and the keyboard follows it', async () => {
    const ref = React.createRef<HTMLAnchorElement>();
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    await renderIn(
      design,
      <Link
        ref={ref}
        href="#storm"
        appearance="quiet"
        hrefLang="de"
        aria-current="page"
        className="mine"
        rel="author"
        external
        onClick={onClick}
      >
        Storm
      </Link>,
      { strings: { newWindow: 'neues Fenster' } },
    );
    expect(ref.current).toBe(slot('link'));
    expect(ref.current!.matches('.mine[hreflang="de"][aria-current="page"][data-appearance="quiet"]')).toBe(true);
    // What the app says about the page wins.
    expect(ref.current!.rel).toBe('author');
    expect(ref.current!.textContent).toBe('Storm neues Fenster');
    await pressTab();
    expect(document.activeElement).toBe(ref.current);
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledOnce();
  });

  test.each(['ltr', 'rtl'] as const)('in a text it breaks as the text does, %s', async (direction) => {
    await renderIn(
      design,
      <div style={{ width: 160 }}>
        <Link href="#storm" external>
          Fahrplanabweichungsbenachrichtigungseinstellungen für jede Überfahrt
        </Link>
      </div>,
      { direction },
    );
    expect(slot('link').parentElement!.scrollWidth).toBeLessThanOrEqual(161);
    expect(slot('link').getClientRects().length).toBeGreaterThan(1);
  });
});
