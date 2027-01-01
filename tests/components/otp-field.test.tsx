import { OtpField } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('OtpField in $id', (design) => {
  test('shows its content', async () => {
    const screen = await renderIn(design, <OtpField>Content</OtpField>);
    await expect.element(screen.getByText('Content')).toBeVisible();
  });
});
