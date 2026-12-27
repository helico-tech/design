import { Container, SiteShell, type SiteShellProps, Text } from '@helico-tech/ui';
import { afterEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, pressTab, renderIn, slot, slots } from '../support/render';

const { innerWidth: width, innerHeight: height } = window;
afterEach(async () => {
  await page.viewport(width, height);
});
const site = (props: Partial<SiteShellProps> = {}): React.ReactElement => (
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
    <Container width="prose">
      <h2 id="storm">The storm</h2>
      <Text>West</Text>
    </Container>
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
});
