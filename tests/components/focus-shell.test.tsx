import { Button, Field, FocusShell, Stack, TextField } from '@helico-tech/ui';
import { afterEach, describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { designs } from '../support/designs';
import { isInSight, renderIn, slot } from '../support/render';

const task = (
  <FocusShell
    title="Choose a password for the crew of Noorderlicht"
    description="You use it on every ship. Nobody else can see it."
    brand="Veldhaven Ferries"
    legal="We keep your address as long as you work for us."
  >
    <Stack gap="lg">
      {Array.from({ length: 9 }, (_, index) => `Password ${index + 1}`).map((label) => (
        <Field key={label} label={label} description="At least 12 characters." orientation="vertical">
          <TextField type="password" />
        </Field>
      ))}
      <Button variant="primary">Save and go on</Button>
    </Stack>
  </FocusShell>
);

/** Larger text only, as people can choose in Firefox. The sizes of a design are in pixels, so its tokens have to grow. */
const growText = (factor: number): void => {
  const root = document.querySelector<HTMLElement>('[data-design]')!;
  const sizes = [...document.styleSheets]
    .flatMap((sheet) =>
      [...sheet.cssRules]
        .map((rule) => rule.cssText)
        .join('\n')
        .match(/--ui-(?:text|leading)-[\w-]+/g),
    )
    .filter((name) => name !== null);
  const style = getComputedStyle(root);
  // A design without tokens for its text inherits the size.
  root.style.fontSize = `${Number.parseFloat(style.fontSize) * factor}px`;
  const grown = [...new Set(sizes)].map((name) => [name, Number.parseFloat(style.getPropertyValue(name))] as const);
  for (const [name, size] of grown) if (size > 4) root.style.setProperty(name, `${size * factor}px`);
};

afterEach(() => scrollTo(0, 0));

describe.each(designs)('FocusShell in $id', (design) => {
  test('is the main part of the page, with the task as its name and only heading', async () => {
    const screen = await renderIn(design, task);
    await expect.element(screen.getByRole('main', { name: /^Choose a password/ })).toBeVisible();
    expect(screen.getByRole('main').elements()).toHaveLength(1);
    expect(screen.getByRole('heading').elements()).toEqual([slot('focus-shell-title')]);
    expect(slot('focus-shell-title').tagName).toBe('H1');
    await expect.element(screen.getByText('Veldhaven Ferries')).toBeVisible();
    await expect.element(screen.getByText(/^We keep your address/)).toBeVisible();
  });

  test('leaves out what an app does not give', async () => {
    await renderIn(design, <FocusShell title="Sign in">Mail address</FocusShell>);
    for (const part of ['brand', 'description', 'legal'])
      expect(document.querySelector(`[data-slot="focus-shell-${part}"]`)).toBeNull();
  });

  test('stands in the middle when there is room', async () => {
    await page.viewport(1000, 900);
    await renderIn(design, <FocusShell title="Sign in">Mail address</FocusShell>);
    const { left, right, top, bottom } = slot('focus-shell-panel').getBoundingClientRect();
    expect(Math.abs(left - (innerWidth - right))).toBeLessThanOrEqual(1);
    expect(Math.abs(top - (innerHeight - bottom))).toBeLessThanOrEqual(1);
  });

  test.each([100, 200])('shows all of it on the smallest screen, with text at %i%%', async (percent) => {
    await page.viewport(320, 480);
    const screen = await renderIn(design, task);
    const { fontSize } = getComputedStyle(slot('focus-shell-title'));
    growText(percent / 100);
    expect(getComputedStyle(slot('focus-shell-title')).fontSize).toBe(
      `${(Number.parseFloat(fontSize) * percent) / 100}px`,
    );
    // It is higher than the screen, and starts at the top.
    expect(document.documentElement.scrollHeight).toBeGreaterThan(480);
    expect(scrollY).toBe(0);
    expect(slot('focus-shell-panel').getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    // The words. The ring around a field may stick out of the panel, which cuts nothing.
    const words = ['brand', 'title', 'description', 'legal'].map((part) => slot(`focus-shell-${part}`));
    for (const element of [...words, ...document.querySelectorAll('label, p')])
      expect(element.scrollWidth, element.textContent).toBeLessThanOrEqual(element.clientWidth);
    slot('focus-shell-title').scrollIntoView({ block: 'center' });
    expect(isInSight(slot('focus-shell-title'))).toBe(true);
    const legal = screen.getByText(/^We keep your address/).element();
    legal.scrollIntoView({ block: 'center' });
    expect(isInSight(legal)).toBe(true);
  });
});
