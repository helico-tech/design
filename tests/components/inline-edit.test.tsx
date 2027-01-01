import { InlineEdit } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('InlineEdit in $id', (design) => {
  test('shows its content', async () => {
    const screen = await renderIn(design, <InlineEdit>Content</InlineEdit>);
    await expect.element(screen.getByText('Content')).toBeVisible();
  });
});
