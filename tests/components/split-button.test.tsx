import { MenuItem, SplitButton } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('SplitButton in $id', (design) => {
  test('does the usual thing at once, and has the others in a menu', async () => {
    const [onSave, onCopy] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <SplitButton onClick={onSave} items={<MenuItem onClick={onCopy}>Save as a copy</MenuItem>} size="sm">
        Save
      </SplitButton>,
    );
    await screen.getByRole('button', { name: 'Save' }).click();
    expect(onSave).toHaveBeenCalledTimes(1);
    await screen.getByRole('button', { name: 'More options' }).click();
    await page.getByRole('menuitem', { name: 'Save as a copy' }).click();
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  test('has the menu wait while the action goes on', async () => {
    const screen = await renderIn(
      design,
      <SplitButton loading items={<MenuItem>Save as a copy</MenuItem>}>
        Save
      </SplitButton>,
    );
    await expect.element(screen.getByRole('button', { name: 'More options' })).toBeDisabled();
  });
});
