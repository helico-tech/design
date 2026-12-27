import {
  Button,
  Checkbox,
  Container,
  DesignProvider,
  DrawerClose,
  Prose,
  SiteAsideTrigger,
  SiteShell,
  type SiteShellProps,
  Text,
} from '@helico-tech/ui';
import type * as React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs, wearOnly } from '../support/designs';
import { isShown, pressTab, renderIn, settle, slot, slots } from '../support/render';

const { innerWidth: width, innerHeight: height } = window;
afterEach(async () => {
  await page.viewport(width, height);
});
const site = ({ children, ...props }: Partial<SiteShellProps> = {}): React.ReactElement => (
  <SiteShell
    brand={{ name: 'Veldhaven', href: '#home' }}
    nav={[
      { label: 'Stories', href: '#stories', current: true },
      { label: 'Ships', href: '#ships' },
    ]}
    footer="Contact"
    note="2026"
    {...props}
  >
    {children ?? (
      <Container width="prose">
        <h2 id="storm">The storm</h2>
        <Text>West</Text>
      </Container>
    )}
  </SiteShell>
);

describe.each(designs)('SiteShell in $id', (design) => {
  test('has the landmarks of a page, and says which part is open', async () => {
    await page.viewport(1100, 700);
    const screen = await renderIn(design, site());
    await expect.element(screen.getByRole('banner')).toBeVisible();
    await expect.element(screen.getByRole('main').getByText('The storm')).toBeVisible();
    await expect.element(screen.getByRole('contentinfo').getByText('2026')).toBeVisible();
    await expect.element(screen.getByRole('link', { name: 'Stories' })).toHaveAttribute('aria-current', 'page');
    expect(slot('site-shell').getBoundingClientRect().height).toBeGreaterThanOrEqual(700);
  });

  test('has filters beside the page, and in a drawer when there is no room', async () => {
    const aside = {
      title: 'Filters',
      children: <Checkbox label="Late" />,
      footer: <DrawerClose>Show 48</DrawerClose>,
    };
    const children = (
      <Container>
        <SiteAsideTrigger>Filter</SiteAsideTrigger>
        <Text>48 crossings</Text>
      </Container>
    );
    await page.viewport(1300, 700);
    const screen = await renderIn(design, site({ aside, children, sticky: true }));
    const beside = slot('site-shell-aside');
    await expect.element(screen.getByRole('complementary', { name: 'Filters' })).toBeVisible();
    expect(beside.getBoundingClientRect().right).toBeLessThanOrEqual(
      slot('site-shell-main').getBoundingClientRect().left + 0.5,
    );
    expect(getComputedStyle(slot('site-shell-aside-trigger')).display).toBe('none');

    await page.viewport(390, 700);
    await settle();
    expect(getComputedStyle(beside).display).toBe('none');
    const open = screen.getByRole('button', { name: 'Filter', exact: true });
    await open.click();
    const drawer = page.getByRole('dialog', { name: 'Filters' });
    await expect.element(drawer.getByRole('checkbox', { name: 'Late' })).toBeVisible();
    await drawer.getByRole('button', { name: 'Show 48' }).click();
    await expect.poll(() => slots('drawer').length).toBe(0);
    await expect.element(open).toHaveFocus();
  });

  test('leaves the lists of an article as they are', async () => {
    const list = (
      <ul>
        <li>Eleven cars</li>
        <li>One truck</li>
      </ul>
    );
    const screen = await renderIn(design, site({ children: <Prose>{list}</Prose> }));
    const [first, second] = ['Eleven cars', 'One truck'].map((name) =>
      screen.getByText(name).element().getBoundingClientRect(),
    );
    expect(second!.top).toBeGreaterThanOrEqual(first!.bottom);
    expect(second!.left).toBe(first!.left);
  });

  test('keeps room for a long name on a phone', async () => {
    await page.viewport(320, 700);
    const brand = { name: 'Donaudampfschifffahrtsgesellschaft Veldhaven', href: '#home' };
    await renderIn(design, site({ brand, actions: <Button>Jetzt buchen</Button> }));
    const box = (name: string): DOMRect => slot(name).getBoundingClientRect();
    expect(box('site-shell-brand').width).toBeGreaterThanOrEqual(144);
    expect(box('site-shell-menu').right).toBeGreaterThan(box('site-shell-bar').right - 32);
    for (const name of ['brand', 'actions', 'menu'])
      expect(box(`site-shell-${name}`).right, name).toBeLessThanOrEqual(320);
  });

  test('has a link to the content as the first stop', async () => {
    await page.viewport(1100, 700);
    const screen = await renderIn(design, site());
    await pressTab();
    await expect.element(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('main')).toHaveFocus();
  });

  test('keeps the links in a menu on a phone', async () => {
    await page.viewport(390, 700);
    const screen = await renderIn(design, site());
    expect(isShown(page.elementLocator(slot('site-shell-nav')))).toBe(false);
    await screen.getByRole('button', { name: 'Menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect.element(menu.getByRole('link', { name: 'Ships' })).toBeVisible();
  });

  test('closes the menu when people follow a link in it, and gives the focus back', async () => {
    await page.viewport(390, 700);
    const go = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const link = (label: string): React.ReactElement => (
      <a href={`/${label}`} onClick={go}>
        {label}
      </a>
    );
    const nav = ['Stories', 'Ships'].map((label) => ({ label, render: link(label) }));
    const screen = await renderIn(design, site({ nav }));
    const button = screen.getByRole('button', { name: 'Menu' });
    await button.click();
    const ships = page.getByRole('dialog').getByRole('link', { name: 'Ships' });
    await expect.element(ships).toBeVisible();
    // A new tab leaves this page as it is.
    ships.element().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
    await settle();
    expect(slots('drawer')).toHaveLength(1);
    await ships.click();
    expect(go).toHaveBeenCalledTimes(2);
    await expect.poll(() => slots('drawer').length).toBe(0);
    await expect.element(button).toHaveFocus();
  });

  test('keeps what a link or the keyboard goes to out from under a header that stays', async () => {
    await page.viewport(1200, 500);
    const contents = ['one', 'two', 'three'].map((id) => ({ id, label: `Chapter ${id}` }));
    const text = (
      <Container width="prose">
        {contents.map(({ id, label }, index) => (
          <section key={id}>
            <h2 id={id}>{label}</h2>
            <div style={{ blockSize: index === 2 ? 40 : 900 }}>The wind</div>
          </section>
        ))}
        <Button>Book</Button>
      </Container>
    );
    await renderIn(design, site({ contents, sticky: true, children: text }));
    const header = slot('site-shell-header');
    const isFree = (element: Element): boolean =>
      element.getBoundingClientRect().top >= header.getBoundingClientRect().bottom &&
      element.getBoundingClientRect().bottom <= innerHeight;
    const list = (): (string | null)[] =>
      slots('site-shell-contents-link').map((link) => link.getAttribute('aria-current'));
    document.querySelector('#two')!.scrollIntoView();
    expect(header.getBoundingClientRect().top).toBe(0);
    expect(isFree(document.querySelector('#two')!)).toBe(true);
    expect(isFree(slot('site-shell-contents').querySelector('a')!)).toBe(true);
    await expect.poll(list).toEqual([null, 'location', null]);
    // The last chapter is too short to come up, and people read it all the same.
    scrollTo(0, document.documentElement.scrollHeight);
    await expect.poll(list).toEqual([null, null, 'location']);
    scrollTo(0, 0);
    await expect.poll(list).toEqual(['location', null, null]);
  });

  test.each(['ltr', 'rtl'] as const)('has room for long names and many links: %s', async (direction) => {
    const nav = [
      'Betriebsgenehmigungen',
      'Fahrplanauskunft',
      'Donaudampfschifffahrt',
      'Rechtsschutzversicherung',
      'Unternehmen',
    ].map((label, index) => ({ label, href: `#${index}`, current: index === 1 }));
    await renderIn(
      design,
      site({
        nav,
        brand: { name: 'Donaudampfschifffahrtsgesellschaft Veldhaven und Skarholm' },
        actions: <Button size="sm">Jetzt buchen</Button>,
        note: 'Gemacht in Veldhaven von der Donaudampfschifffahrtsgesellschaft',
      }),
      { direction },
    );
    for (const wide of [320, 390, 760, 1100]) {
      // oxlint-disable-next-line no-await-in-loop -- There is one window.
      await page.viewport(wide, 700);
      // oxlint-disable-next-line no-await-in-loop -- The same.
      await settle();
      // Not `scrollWidth`: the area to press of a button at the edge may be larger than the button.
      const outside = [...slot('site-shell').querySelectorAll<HTMLElement>('[data-slot^="site-shell"]')].filter(
        (part) => part.getBoundingClientRect().left < -1 || part.getBoundingClientRect().right > wide + 1,
      );
      expect(
        outside.map((part) => part.dataset['slot']),
        `${wide}`,
      ).toEqual([]);
      const parts = [
        slot('site-shell-brand'),
        slot('site-shell-actions'),
        slot('site-shell-menu'),
        ...slots('site-shell-link'),
      ];
      const boxes = parts.map((part) => part.getBoundingClientRect()).filter((box) => box.width > 0);
      for (const [index, box] of boxes.entries()) {
        expect(box.left, `${wide}`).toBeGreaterThanOrEqual(-1);
        expect(box.right, `${wide}`).toBeLessThanOrEqual(wide + 1);
        for (const other of boxes.slice(index + 1)) {
          const isApart =
            box.right <= other.left + 1 ||
            other.right <= box.left + 1 ||
            box.bottom <= other.top + 1 ||
            other.bottom <= box.top + 1;
          expect(isApart, `two parts lie on each other at ${wide}`).toBe(true);
        }
      }
      const brand = slot('site-shell-brand');
      expect(brand.scrollWidth, `${wide}`).toBeLessThanOrEqual(brand.clientWidth + 1);
      const isAtStart =
        direction === 'ltr'
          ? brand.getBoundingClientRect().left < wide / 2
          : brand.getBoundingClientRect().right > wide / 2;
      expect(isAtStart).toBe(true);
    }
  });

  test('works as the HTML of a server with a strict content policy', async () => {
    await page.viewport(1200, 700);
    const app = (
      <DesignProvider design={design}>
        {site({ sticky: true, contents: [{ id: 'storm', label: 'The storm' }] })}
      </DesignProvider>
    );
    const container = document.createElement('div');
    document.body.prepend(container);
    container.innerHTML = renderToString(app);
    // The styles of the design come with the element, as in `renderIn`.
    wearOnly(design.id);
    expect(container.querySelectorAll('[style], script')).toHaveLength(0);
    for (const name of ['site-shell-contents', 'site-shell-nav', 'site-shell-footer'])
      expect(slot(name).checkVisibility(), name).toBe(true);
    // A link to a heading works before React has measured the header.
    expect(Number.parseFloat(getComputedStyle(document.querySelector('#storm')!).scrollMarginTop)).toBeGreaterThan(40);
    const root = hydrateRoot(container, app);
    await expect.poll(() => slots('site-shell-contents-link')[0]!.getAttribute('aria-current')).toBe('location');
    root.unmount();
    container.remove();
  });

  test('gives what an app sets to the frame, and leaves out what is empty', async () => {
    const ref = vi.fn();
    const screen = await renderIn(
      design,
      site({ ref, id: 'site', className: 'mine', nav: [], footer: null, note: undefined, actions: null }),
    );
    expect(ref).toHaveBeenCalledWith(slot('site-shell'));
    expect(slot('site-shell').id).toBe('site');
    expect(slot('site-shell').className).toBe('mine');
    expect(screen.getByRole('navigation').elements()).toHaveLength(0);
    expect(screen.getByRole('contentinfo').elements()).toHaveLength(0);
    expect(slots('site-shell-actions')).toHaveLength(0);
  });

  test('has the headings beside the text only when there is room', async () => {
    await page.viewport(1200, 700);
    const contents = [{ id: 'storm', label: 'The storm' }];
    await renderIn(design, site({ contents }));
    const list = page.elementLocator(slot('site-shell-contents'));
    await expect.poll(() => isShown(list)).toBe(true);
    await expect.poll(() => slots('site-shell-contents-link')[0]!.getAttribute('aria-current')).toBe('location');
    await page.viewport(700, 700);
    await expect.poll(() => isShown(list)).toBe(false);
  });

  test('its drawers close when there is room for what is in them, and the keyboard goes on there', async () => {
    const aside = { title: 'Filters', children: <Checkbox label="Late" /> };
    const children = (
      <Container>
        <SiteAsideTrigger>Filter</SiteAsideTrigger>
      </Container>
    );
    await page.viewport(360, 700);
    const screen = await renderIn(design, site({ aside, children }));
    await screen.getByRole('button', { name: 'Menu' }).click();
    await expect.poll(() => slots('drawer').length).toBe(1);
    await expect.poll(() => slot('drawer').contains(document.activeElement)).toBe(true);
    await page.viewport(1300, 700);
    await expect.poll(() => slots('drawer').length).toBe(0);
    await expect.poll(() => slot('site-shell-nav').contains(document.activeElement)).toBe(true);
    await page.viewport(360, 700);
    await screen.getByRole('button', { name: 'Filter', exact: true }).click();
    await expect.poll(() => slots('drawer').length).toBe(1);
    await expect.poll(() => slot('drawer').contains(document.activeElement)).toBe(true);
    await page.viewport(1300, 700);
    await expect.poll(() => slots('drawer').length).toBe(0);
    await expect.poll(() => slot('site-shell-aside').contains(document.activeElement)).toBe(true);
  });

  test('the button of the filters does what the app says first', async () => {
    await page.viewport(390, 700);
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const children = <SiteAsideTrigger onClick={onClick}>Filter</SiteAsideTrigger>;
    const aside = { title: 'Filters', children: <Checkbox label="Late" /> };
    const screen = await renderIn(design, site({ aside, children }));
    await screen.getByRole('button', { name: 'Filter', exact: true }).click();
    await settle();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(slots('drawer')).toHaveLength(0);
  });

  test('says its name once, also when a design writes it at the foot too', async () => {
    const screen = await renderIn(design, site());
    expect(slot('site-shell-footer-brand').textContent).toBe('Veldhaven');
    await expect.element(screen.getByRole('contentinfo')).not.toHaveAccessibleDescription('Veldhaven');
    expect(slot('site-shell-footer-brand').getAttribute('aria-hidden')).toBe('true');
  });
});
