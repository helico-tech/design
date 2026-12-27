import type { Page } from '@playwright/test';
import { designs, expect, open, test } from './showcase';

const count = (page: Page) => page.getByRole('main').getByRole('status').first();

/** What a screen reader says of the count: every text that the place for it has had. */
async function listen(page: Page): Promise<() => Promise<string[]>> {
  await count(page).evaluate((output) => {
    const said: string[] = [];
    Object.assign(globalThis, { said });
    new MutationObserver(() => said.push(output.textContent)).observe(output, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  });
  return () => page.evaluate(() => (globalThis as unknown as { said: string[] }).said);
}
const rows = (page: Page) => page.getByRole('table', { name: 'Results' }).getByRole('rowheader');

for (const design of designs) {
  test.describe(design, () => {
    test('find a story, read it, and come back to the same place', async ({ page }) => {
      await open(page, '/blog', { design });
      const stories = page.getByRole('region', { name: 'Stories' });
      await expect(page.getByRole('link', { name: 'Read the story' })).toBeVisible();

      const pages = page.getByRole('navigation', { name: 'Pages' });
      await pages.getByRole('link', { name: 'Page 3' }).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/page=3/);
      await expect(page.getByRole('link', { name: 'Read the story' })).toHaveCount(0);
      expect(await stories.getByRole('heading', { level: 2 }).count()).toBeLessThanOrEqual(12);

      const last = stories.getByRole('heading', { level: 2 }).last().getByRole('link');
      const title = (await last.textContent())!;
      await last.focus();
      // WebKit scrolls to it some time after it has the focus.
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
      const place = await page.evaluate(() => scrollY);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(page).toHaveTitle(`${title} - Veldhaven Ferries`);
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
      await page.goBack();
      await expect(page.getByRole('heading', { level: 1, name: 'Stories from the water' })).toBeVisible();
      await expect.poll(() => page.evaluate((y) => Math.abs(scrollY - y), place)).toBeLessThan(3);

      await page
        .getByRole('navigation', { name: 'Topics' })
        .getByRole('link', { name: /^Harbour/ })
        .click();
      await expect(page).toHaveURL(/topic=Harbour/);
      await expect(page).not.toHaveURL(/page=/);
      await expect(stories.getByRole('heading', { level: 2 })).toHaveCount(7);
    });

    test('says it when there is no story at an address, and shows no other one', async ({ page }) => {
      await open(page, '/article?story=nope', { design });
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Story not found');
      await expect(page).toHaveTitle('Story not found - Veldhaven Ferries');
      await page.getByRole('main').getByRole('link', { name: 'All stories' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Stories from the water' })).toBeVisible();
    });

    test('read the long story: its notes, its headings and its list of contents', async ({ page }) => {
      await open(page, '/article', { design });
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Why the 07:10 to Skarholm left early');
      const words = await page.locator('[data-slot="prose"]').innerText();
      expect(words.split(/\s+/).length).toBeGreaterThan(1500);

      // To a note and back to the same words.
      await page.getByRole('link', { name: 'Note 3', exact: true }).focus();
      await page.keyboard.press('Enter');
      const back = page.getByRole('link', { name: 'Back to the text of note 3' });
      await expect(back).toBeInViewport();
      await back.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('link', { name: 'Note 3', exact: true })).toBeInViewport();

      // The list says where people are, and J and K go from heading to heading.
      const contents = page.getByRole('navigation', { name: 'On this page' });
      await contents.getByRole('link', { name: 'The question on the quay' }).click();
      await expect(contents.locator('[aria-current]')).toHaveText('The question on the quay');
      await page.keyboard.press('j');
      await expect(page.locator(':focus')).toHaveText('What we do from now on');
      await expect(contents.locator('[aria-current]')).toHaveText('What we do from now on');
      await page.keyboard.press('k');
      await expect(page.locator(':focus')).toHaveText('The question on the quay');
    });

    test('on paper the story is black on white, without the bars', async ({ page }) => {
      await open(page, '/article', { design, scheme: 'dark' });
      await page.emulateMedia({ media: 'print' });
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
      await expect(page.getByRole('navigation', { name: 'On this page' })).toBeHidden();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const light = await page
        .locator('[data-slot="prose"] p')
        .first()
        .evaluate((text) => {
          const context = document.createElement('canvas').getContext('2d')!;
          context.fillStyle = getComputedStyle(text).color;
          context.fillRect(0, 0, 1, 1);
          return Math.max(...context.getImageData(0, 0, 1, 1).data.slice(0, 3));
        });
      expect(light).toBeLessThan(130);
    });

    test('search the archive, narrow it down, and go back', async ({ page }) => {
      await open(page, '/browse', { design });
      await expect(count(page)).toHaveText('5,000 results');
      const said = await listen(page);
      await page.keyboard.press('/');
      await page.keyboard.type('skarholm storm', { delay: 20 });
      await expect(count(page)).toHaveText(/^\d+ results for “skarholm storm”$/);
      await expect(rows(page).first().locator('mark').first()).toHaveText(/skarholm|storm/i);
      await expect(page).toHaveURL(/q=skarholm(\+|%20)storm/);
      expect(await said()).toHaveLength(1);

      await page.getByRole('checkbox', { name: /^Late/ }).click();
      const chips = page.getByRole('group', { name: 'Filters that are on' });
      await expect(chips.getByText('Late')).toBeVisible();
      await expect(rows(page).first()).toBeVisible();
      await expect.poll(async () => (await said()).length).toBe(2);
      const narrowed = await count(page).textContent();

      // One crossing opens beside the results, and the way back closes it.
      await rows(page).first().getByRole('link').click();
      const crossing = page.getByRole('dialog');
      await expect(crossing.getByText('Captain')).toBeVisible();
      await expect(page).toHaveURL(/open=/);
      await page.goBack();
      await expect(crossing).toBeHidden();
      await expect(count(page)).toHaveText(narrowed!);

      await chips.getByRole('button', { name: /Late/ }).press('Enter');
      await expect(chips.getByText('Late')).toHaveCount(0);
      // The chip is gone, and the keyboard is still in the page.
      expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
    });

    test('choose from 300 ships, and share the address', async ({ page }) => {
      await open(page, '/browse', { design });
      const ship = page.getByRole('combobox', { name: 'Ship' });
      await ship.fill('zuidpoort');
      await expect(page.getByRole('option')).toHaveCount(1);
      await page.getByRole('option').click();
      await expect(page).toHaveURL(/ship=Zuidpoort/);
      await page.keyboard.press('Escape');
      await page.getByRole('radio', { name: 'Cards' }).click();
      await expect(page).toHaveURL(/view=cards/);
      await expect(count(page)).toHaveText(/^\d+ results$/);
      const results = await count(page).textContent();
      const titles = page.getByRole('main').getByRole('heading', { level: 2 });
      await expect(titles.first()).toContainText('Zuidpoort');
      const first = await titles.allTextContents();
      // Not while a picture is on its way: that would be a request that failed.
      await page.waitForLoadState('networkidle');
      await page.reload();
      await expect(count(page)).toHaveText(results!);
      expect(await titles.allTextContents()).toEqual(first);
    });

    test('come back from a story to the same place in the results', async ({ page }) => {
      await open(page, '/browse', { design, type: 'Story', page: '2' });
      await expect(rows(page)).toHaveCount(11);
      const last = rows(page).last().getByRole('link');
      await last.scrollIntoViewIfNeeded();
      const place = await page.evaluate(() => scrollY);
      await last.click();
      await expect(page).toHaveURL(/\/article/);
      await page.goBack();
      await expect(rows(page)).toHaveCount(11);
      await expect.poll(() => page.evaluate((y) => Math.abs(scrollY - y), place)).toBeLessThan(3);
    });

    test('a slow answer keeps the old results, no result helps, and an error can be tried again', async ({ page }) => {
      await open(page, '/browse', { design, state: 'slow' });
      await expect(count(page)).toHaveText('5,000 results');
      await page.getByRole('searchbox', { name: 'Search the archive' }).fill('skarhlom');
      await expect(page.getByText('Still looking. These are the results from before.')).toBeVisible();
      await expect(rows(page)).toHaveCount(25);
      await expect(page.getByRole('heading', { name: 'Nothing found for “skarhlom”' })).toBeVisible();
      await page.getByRole('button', { name: /^Search for “Skarholm” \(/ }).click();
      await expect(count(page)).toHaveText(/results for “Skarholm”$/);

      await open(page, '/browse', { design, state: 'failed', q: 'fog' });
      await expect(page.getByRole('heading', { name: 'The archive does not answer' })).toBeVisible();
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(count(page)).toHaveText(/results for “fog”$/);
    });

    test('on a phone the filters are in a drawer', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 700 });
      await open(page, '/browse', { design });
      await page.getByRole('button', { name: 'Filters' }).click();
      const drawer = page.getByRole('dialog', { name: 'Filters' });
      await drawer.getByRole('combobox', { name: 'Order' }).click();
      await page.getByRole('option', { name: 'Oldest first' }).click();
      await drawer.getByRole('checkbox', { name: /^Story/ }).click();
      await drawer.getByRole('button', { name: 'Show 36 results' }).click();
      await expect(drawer).toBeHidden();
      await expect(count(page)).toHaveText('36 results');
      await expect(page).toHaveURL(/sort=oldest/);
    });
  });
}
