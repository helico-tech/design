import { SavedViews } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

const views = [
  { id: 'all', label: 'All', fixed: true },
  { id: 'late', label: 'Pay late', count: 412 },
];

describe.each(designs)('SavedViews in $id', (design) => {
  test('chooses a view, and saves what people see under a new name', async () => {
    const [onValueChange, onSaveNew, onReorder] = [vi.fn(), vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <SavedViews
        views={views}
        value="late"
        changed
        onValueChange={onValueChange}
        onSaveNew={onSaveNew}
        onReorder={onReorder}
      />,
    );
    await expect.element(screen.getByRole('button', { name: /^Pay late/ })).toHaveAttribute('aria-current', 'true');
    await screen.getByRole('button', { name: 'All', exact: true }).click();
    expect(onValueChange).toHaveBeenCalledWith('all');
    const options = screen.getByRole('button', { name: 'Options for Pay late' });
    await options.click();
    await screen.getByRole('menuitem', { name: 'Move back' }).click();
    expect(onReorder).toHaveBeenCalledWith(['late', 'all']);
    await options.click();
    await screen.getByRole('menuitem', { name: 'Save as a new view' }).click();
    const name = screen.getByRole('textbox', { name: 'Name of the view' });
    await name.fill(' Freight ');
    await userEvent.keyboard('{Enter}');
    expect(onSaveNew).toHaveBeenCalledWith('Freight');
    await expect.element(name).not.toBeInTheDocument();
  });
});
