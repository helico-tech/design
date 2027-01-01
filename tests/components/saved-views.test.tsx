import { SavedViews, type SavedViewsProps } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const views = [
  { id: 'all', label: 'All', fixed: true },
  { id: 'late', label: 'Pay late', count: 412 },
];

const chosen = (): HTMLElement => slots('saved-views-item').find((item) => item.matches('[data-selected]'))!;
const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true });
const choose = async (view: string, item: string): Promise<void> => {
  await button(`Options for ${view}`).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
};

/** Keeps the views as an app does. */
function Views({ start = views, ...props }: Partial<SavedViewsProps> & { start?: SavedViewsProps['views'] }) {
  const [all, setAll] = React.useState(start);
  const [value, setValue] = React.useState<string | null>('late');
  return (
    <SavedViews
      views={all}
      value={value}
      onValueChange={setValue}
      onSaveNew={(label) => {
        setAll([...all, { id: label, label }]);
        setValue(label);
      }}
      onRename={(id, label) => setAll(all.map((one) => (one.id === id ? { ...one, label } : one)))}
      onReorder={(ids) => setAll(ids.map((id) => all.find((one) => one.id === id)!))}
      onDelete={(id) => {
        setAll(all.filter((one) => one.id !== id));
        setValue('all');
      }}
      {...props}
    />
  );
}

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

  test('renames, moves and deletes, and the keys stay at the button of the menu', async () => {
    const screen = await renderIn(design, <Views />);
    await choose('Pay late', 'Rename');
    const name = page.getByRole('textbox', { name: 'Name of the view' });
    await expect.element(name).toHaveFocus();
    await expect.element(name).toHaveValue('Pay late');
    await name.fill('Late');
    await userEvent.keyboard('{Enter}');
    await expect.element(button('Options for Late')).toHaveFocus();
    await choose('Late', 'Move back');
    expect(slots('saved-views-item').map((item) => item.textContent)).toEqual(['Late412', 'All']);
    await expect.element(screen.getByText('Late: place 1 of 2')).toBeInTheDocument();
    await button('Options for Late').click();
    await expect.element(page.getByRole('menuitem', { name: 'Move back' })).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    expect(slots('saved-views-item').map((item) => item.textContent)).toEqual(['All']);
    await expect.element(button('Options for All')).toHaveFocus();
  });

  test('renames the original view after the active view changes', async () => {
    const onRename = vi.fn();
    const screen = await renderAgainIn(design, <Views onRename={onRename} />);
    await choose('Pay late', 'Rename');
    await page.getByRole('textbox', { name: 'Name of the view' }).fill('Late');
    await screen.rerender(<Views onRename={onRename} value="all" />);
    await userEvent.keyboard('{Enter}');
    expect(onRename).toHaveBeenCalledExactlyOnceWith('late', 'Late');
  });

  test.each(['removed', 'fixed'] as const)('closes Rename if its view is %s', async (change) => {
    const onRename = vi.fn();
    const screen = await renderAgainIn(design, <Views onRename={onRename} />);
    await choose('Pay late', 'Rename');
    const changed = change === 'removed' ? views.slice(0, 1) : views.map((view) => ({ ...view, fixed: true }));
    await screen.rerender(<Views onRename={onRename} views={changed} />);
    await expect.element(page.getByRole('textbox', { name: 'Name of the view' })).not.toBeInTheDocument();
    expect(onRename).not.toHaveBeenCalled();
  });

  test('asks for a name, and leaves everything as it was when people go away', async () => {
    const onSaveNew = vi.fn();
    await renderIn(design, <Views onSaveNew={onSaveNew} />);
    await choose('Pay late', 'Save as a new view');
    await expect.element(page.getByRole('textbox', { name: 'Name of the view' })).toHaveFocus();
    // There is one button for the views, and not one more while the name is asked.
    expect(slot('saved-views').querySelectorAll('button')).toHaveLength(3);
    await userEvent.keyboard('  {Enter}');
    await expect.element(button('Save view')).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await expect.element(button('Options for Pay late')).toHaveFocus();
    expect(onSaveNew).not.toHaveBeenCalled();
    // What was typed for one name is not in the field for the next one.
    await choose('Pay late', 'Rename');
    await expect.element(page.getByRole('textbox', { name: 'Name of the view' })).toHaveValue('Pay late');
  });

  test.each(['ltr', 'rtl'] as const)('keeps the view that is on in sight on a phone, %s', async (direction) => {
    await page.viewport(320, 640);
    const many = ['Alle', 'Zahlungsverzug', 'Gefahrgutbeauftragte', 'Kühlkettenüberwachung', 'Norden'].map((label) => ({
      id: label,
      label,
      count: 1204,
    }));
    const own = (value: string) => (
      <main style={{ padding: 8 }}>
        <SavedViews views={[...many]} value={value} changed onValueChange={vi.fn()} onSaveNew={vi.fn()} />
      </main>
    );
    const screen = await renderAgainIn(design, own('Kühlkettenüberwachung'), {
      direction,
      strings: { viewChanged: 'Geändert' },
    });
    const list = slot('saved-views-list');
    const seen = (): boolean => {
      const [item, box] = [chosen(), list].map((one) => one.getBoundingClientRect());
      return item!.left >= box!.left - 1 && item!.right <= box!.right + 1;
    };
    expect(seen()).toBe(true);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    const menu = button('Options for Kühlkettenüberwachung').element().getBoundingClientRect();
    expect(menu.left).toBeGreaterThanOrEqual(0);
    expect(menu.right).toBeLessThanOrEqual(320);
    // Where people scroll to stays, also when the app draws again.
    list.scrollLeft = 0;
    await screen.rerender(own('Kühlkettenüberwachung'));
    expect(list.scrollLeft).toBe(0);
    await screen.rerender(own('Alle'));
    expect(seen()).toBe(true);
    await screen.rerender(own('Norden'));
    expect(seen()).toBe(true);

    const long = 'Grenzüberschreitende Kühlkettenüberwachung und Reservierung';
    many.splice(3, 0, { id: long, label: long, count: 1204 });
    await screen.rerender(own(long));
    expect(seen()).toBe(true);
    const label = chosen().querySelector('[data-slot="saved-views-label"]')!;
    expect(label.textContent).toBe(long);
    expect(label.clientWidth).toBeGreaterThan(0);
    const text = document.createRange();
    text.selectNodeContents(label);
    // The full label may wrap; on a single line it gets an ellipsis.
    if (text.getClientRects().length > 1) expect(label.scrollHeight).toBe(label.clientHeight);
    else {
      expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
      expect(getComputedStyle(label).textOverflow).toBe('ellipsis');
    }
    const count = chosen().querySelector('[data-slot="saved-views-count"]')!.getBoundingClientRect();
    const item = chosen().getBoundingClientRect();
    expect(count.left).toBeGreaterThanOrEqual(item.left);
    expect(count.right).toBeLessThanOrEqual(item.right);
  });
});

test('has only what the app can do, and tells which view it is about', async () => {
  const [onSave, onReset, onShare] = [vi.fn(), vi.fn(), vi.fn()];
  const own = (props: Partial<SavedViewsProps>): React.ReactElement => (
    <SavedViews views={views} value="late" onValueChange={vi.fn()} {...props} />
  );
  const items = (): string[] =>
    page
      .getByRole('menuitem')
      .elements()
      .map((item) => item.textContent);
  const screen = await renderAgainIn(designs[0]!, own({}));
  expect(slot('saved-views').querySelectorAll('button')).toHaveLength(2);
  // Nothing to save or to go back to without changes.
  await screen.rerender(own({ onSave, onReset, onShare }));
  await choose('Pay late', 'Copy link');
  expect(onShare).toHaveBeenCalledWith('late');
  await screen.rerender(own({ onSave, onReset, onShare, changed: true }));
  expect(slot('saved-views-changed').closest('button')).toBe(chosen());
  await button('Options for Pay late').click();
  await expect.poll(items).toHaveLength(3);
  await page.getByRole('menuitem', { name: 'Save view', exact: true }).click();
  expect(onSave).toHaveBeenCalledWith('late');
  await button('Options for Pay late').click();
  await page.getByRole('menuitem', { name: 'Undo changes' }).click();
  expect(onReset).toHaveBeenCalledTimes(1);
  // A view of the app itself: people can go back and share it, but not save, rename or delete it.
  const all = { onSave, onReset, onShare, onRename: vi.fn(), onDelete: vi.fn(), changed: true };
  await screen.rerender(own({ ...all, value: 'all' }));
  await button('Options for All').click();
  await expect.poll(items).toHaveLength(2);
  await userEvent.keyboard('{Escape}');
  // Of no view at all there is only what people see.
  await screen.rerender(own({ ...all, onSaveNew: vi.fn(), value: null }));
  expect(slots('saved-views-item').filter((item) => item.hasAttribute('aria-current'))).toHaveLength(0);
  await button('Options for Views').click();
  await expect.poll(items).toHaveLength(2);
});

test('leaves the focus on the view when there is nothing more to do', async () => {
  function Reset(): React.ReactElement {
    const [changed, setChanged] = React.useState(true);
    return (
      <SavedViews
        views={views}
        value="late"
        onValueChange={vi.fn()}
        changed={changed}
        onReset={() => setChanged(false)}
      />
    );
  }
  await renderIn(designs[0]!, <Reset />);
  await button('Options for Pay late').click();
  await page.getByRole('menuitem').click();
  await expect.poll(() => document.activeElement).toBe(chosen());
});

test('says at which end the row goes on, also when a view comes or goes', async () => {
  const many = ['North', 'South', 'East', 'West', 'Harbour', 'Freight'].map((label) => ({ id: label, label }));
  const row = (shown: SavedViewsProps['views']): React.ReactElement => (
    <div style={{ width: 200 }}>
      <SavedViews views={shown} value="North" onValueChange={() => undefined} />
    </div>
  );
  const screen = await renderAgainIn(designs[0]!, row(many));
  const list = slot('saved-views-list');
  const marks = (): string[] => ['start', 'end'].filter((side) => list.hasAttribute(`data-overflow-${side}`));
  expect(marks()).toEqual(['end']);
  list.scrollLeft = 40;
  await expect.poll(marks).toEqual(['start', 'end']);
  list.scrollLeft = 4000;
  await expect.poll(marks).toEqual(['start']);
  await screen.rerender(row(many.slice(0, 1)));
  await expect.poll(marks).toEqual([]);
});

test('goes with the keys, says numbers in the language of the page, and passes on the rest', async () => {
  const ref = React.createRef<HTMLDivElement>();
  const onValueChange = vi.fn();
  const own = [{ id: 'all', label: 'Alle', count: 5000, icon: <svg data-testid="icon" /> }];
  await renderIn(
    designs[0]!,
    <SavedViews
      ref={ref}
      id="views"
      className="mine"
      label="Ansichten"
      views={own}
      value={null}
      onValueChange={onValueChange}
    />,
    { locale: 'de' },
  );
  const root = slot('saved-views');
  expect(ref.current).toBe(root);
  expect(root).toHaveAttribute('id', 'views');
  expect(root).toHaveClass('mine');
  await expect.element(page.getByRole('group', { name: 'Ansichten' })).toBeVisible();
  expect(slot('saved-views-count').textContent).toBe('5.000');
  expect(slot('saved-views-item').querySelector('svg')).not.toBeNull();
  await pressTab();
  await userEvent.keyboard('{Enter}');
  expect(onValueChange).toHaveBeenCalledWith('all');
});
