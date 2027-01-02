import { designs, expect, open, test } from './showcase';

for (const design of designs) {
  test(`${design} calendar cells do not inherit matrix cell padding`, async ({ page }) => {
    await open(page, '/kit/calendar', { design });
    await Promise.all(
      ['calendar-cell', 'calendar-weekday'].map(async (cell) => {
        const standalone = page.getByRole('region', { name: 'Real use' }).locator(`[data-slot="${cell}"]`).first();
        const inMatrix = page.locator(`.kit-matrix [data-slot="${cell}"]`).first();
        const padding = await standalone.evaluate((element) => getComputedStyle(element).padding);
        await expect(inMatrix).toHaveCSS('padding', padding);
      }),
    );
  });
}
