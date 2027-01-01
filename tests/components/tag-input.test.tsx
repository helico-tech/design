import { TagInput } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('TagInput in $id', (design) => {
  test('shows its content', async () => {
    const screen = await renderIn(design, <TagInput>Content</TagInput>);
    await expect.element(screen.getByText('Content')).toBeVisible();
  });
});
