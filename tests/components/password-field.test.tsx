import { PasswordField } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('PasswordField in $id', (design) => {
  test('shows its content', async () => {
    const screen = await renderIn(design, <PasswordField>Content</PasswordField>);
    await expect.element(screen.getByText('Content')).toBeVisible();
  });
});
