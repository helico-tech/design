import { Button, ShortcutSheet, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn } from '../support/render';

const groups = [
  {
    id: 'edit',
    label: 'Editing',
    shortcuts: [
      { id: 'save', label: 'Save draft', keys: 'Mod+S' },
      { id: 'open', label: 'Open file', keys: 'Mod+O' },
    ],
  },
];

describe.each(designs)('ShortcutSheet in $id', (design) => {
  test('does not steal typed question marks, and searches keys or names without waiting before typing', async () => {
    await page.viewport(320, 620);
    const screen = await renderIn(
      design,
      <>
        <TextField aria-label="Note" />
        <ShortcutSheet groups={groups} trigger={<Button>Show shortcuts</Button>} />
      </>,
      { direction: 'rtl', platform: 'other' },
    );
    const field = screen.getByRole('textbox', { name: 'Note' });
    await field.click();
    await userEvent.keyboard('?');
    await expect.element(field).toHaveValue('?');
    expect(screen.getByRole('dialog').query()).toBeNull();
    const trigger = screen.getByRole('button', { name: 'Show shortcuts' });
    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard('?');
    await userEvent.keyboard('Ctrl+S');
    const search = screen.getByRole('searchbox');
    await expect.element(search).toHaveValue('Ctrl+S');
    expect(screen.getByText('Open file').query()).toBeNull();
    await expect.element(screen.getByText('Save draft')).toBeVisible();
    await search.fill('file');
    await expect.element(screen.getByText('Open file')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(search).toHaveValue('');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => screen.getByRole('dialog').query()).toBeNull();
    await expect.element(trigger).toHaveFocus();
  });

  test('the app can decline opening and close the sheet itself', async () => {
    const change = vi.fn();
    const example = (open: boolean): React.ReactElement => (
      <ShortcutSheet groups={groups} open={open} onOpenChange={change} trigger={<Button>Shortcuts</Button>} />
    );
    const screen = await renderAgainIn(design, example(false));
    await screen.getByRole('button', { name: 'Shortcuts' }).click();
    expect(change).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('dialog').query()).toBeNull();
    await screen.rerender(example(true));
    await expect.element(screen.getByRole('searchbox')).toHaveFocus();
  });
});
