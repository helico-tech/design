import { Listbox } from '@helico-tech/ui/list';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('Listbox in $id', (design) => {
  test('shows its content', async () => {
    const screen = await renderIn(design, <Listbox>Content</Listbox>);
    await expect.element(screen.getByText('Content')).toBeVisible();
  });
});
