import { designs, expect, open, test } from './showcase';

for (const [component, slot] of [
  ['attachment', 'attachment-preview'],
  ['compare-slider', 'compare-before'],
  ['image-cropper', 'crop-image'],
  ['image-field', 'image-field-preview'],
]) {
  test(`the ${component} kit can decode its example picture under the built policy`, async ({ page }) => {
    await open(page, `/kit/${component}`, { design: designs[0]!, scheme: 'dark' });
    const picture = page.locator(`img[data-slot="${slot}"]`).first();
    await expect(picture).toHaveJSProperty('naturalWidth', 360);
    expect(new URL((await picture.getAttribute('src'))!, page.url()).origin).toBe(new URL(page.url()).origin);
  });
}

test('the built image field can preview a picture chosen from disk', async ({ page }) => {
  await open(page, '/kit/image-field', { design: designs[0]! });
  const field = page.locator('[data-cell="square/empty"]');
  await field.locator('[data-slot="file-button-input"]').setInputFiles({
    name: 'postcard.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'),
  });
  const preview = field.getByRole('img', { name: 'The harbour before the crane was built' });
  await expect(preview).toHaveAttribute('src', /^blob:/);
  await expect(preview).toHaveJSProperty('naturalWidth', 10);
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(policy?.split('; ').find((directive) => directive.startsWith('img-src'))).toBe("img-src 'self' blob:");
});
