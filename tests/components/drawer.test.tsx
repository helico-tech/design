import { Button, Drawer, DrawerClose, TextField } from '@helico-tech/ui';
import { afterEach, describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const { innerWidth: width, innerHeight: height } = window;
afterEach(async () => {
  await page.viewport(width, height);
});
const drawer = (
  <Drawer trigger={<Button>Ship</Button>} title="Meridiaan" footer={<DrawerClose>Done</DrawerClose>}>
    <TextField aria-label="Captain" />
  </Drawer>
);

describe.each(designs)('Drawer in $id', (design) => {
  test('comes from the side, starts at the first field and gives the focus back', async () => {
    await page.viewport(1000, 700);
    const screen = await renderIn(design, drawer);
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.element(page.getByRole('dialog', { name: 'Meridiaan' })).toBeVisible();
    await expect.element(page.getByRole('textbox', { name: 'Captain' })).toHaveFocus();
    expect(slot('drawer').dataset['side']).toBe('end');
    await expect.poll(() => Math.round(slot('drawer').getBoundingClientRect().right)).toBeGreaterThan(960);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('drawer').length).toBe(0);
    await expect.element(screen.getByRole('button', { name: 'Ship' })).toHaveFocus();
  });

  test('is at the other side in a language from right to left', async () => {
    await page.viewport(1000, 700);
    const screen = await renderIn(design, drawer, { direction: 'rtl' });
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.poll(() => slots('drawer').length).toBe(1);
    await expect.poll(() => Math.round(slot('drawer').getBoundingClientRect().left)).toBeLessThan(40);
    expect(slot('drawer').dataset['swipeDirection']).toBe('left');
  });

  test('is a sheet at the bottom of a phone', async () => {
    await page.viewport(390, 700);
    const screen = await renderIn(design, drawer);
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.poll(() => slots('drawer').length).toBe(1);
    expect(slot('drawer').dataset['side']).toBe('bottom');
    expect(slot('drawer').dataset['swipeDirection']).toBe('down');
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.poll(() => slots('drawer').length).toBe(0);
  });
});
