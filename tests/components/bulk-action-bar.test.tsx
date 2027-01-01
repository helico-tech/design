import {
  BulkActionBar,
  type BulkActionBarProps,
  everything,
  type IdSet,
  nothing,
  only,
  ToolbarButton,
  withIds,
} from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isInSight, renderAgainIn, renderIn, settleSize, slot, slots } from '../support/render';

function Bar(props: Partial<BulkActionBarProps>): React.ReactElement {
  const [selection, setSelection] = React.useState<IdSet>(only('a', 'b'));
  return (
    <main style={{ padding: 8 }}>
      <button type="button">Before</button>
      <BulkActionBar
        selection={selection}
        total={5000}
        elsewhere={1}
        onClear={() => setSelection(nothing)}
        onSelectAll={() => setSelection(everything)}
        {...props}
      >
        {props.children ?? <ToolbarButton>Block</ToolbarButton>}
      </BulkActionBar>
    </main>
  );
}

describe.each(designs)('BulkActionBar in $id', (design) => {
  test('says how many, chooses all, and leaves the focus somewhere when it goes', async () => {
    const screen = await renderIn(design, <Bar />);
    expect(slot('bulk-action-bar-count').textContent).toBe('Selected: 2. Not in this view: 1');
    // Who hears the page must also know that some of them are not in view.
    await expect.element(screen.getByRole('group', { name: 'Selected: 2. Not in this view: 1' })).toBeVisible();
    await screen.getByRole('button', { name: 'Select all 5,000' }).click();
    expect(slot('bulk-action-bar-count').textContent).toContain('all 5,000');
    // That button is gone, and the keys go on with what comes behind it.
    expect(page.getByRole('button', { name: 'Select all 5,000' }).elements()).toHaveLength(0);
    await expect.element(screen.getByRole('button', { name: 'Block' })).toHaveFocus();
    await screen.getByRole('button', { name: 'Clear selection' }).click();
    expect(slots('bulk-action-bar')).toHaveLength(0);
    await expect.poll(() => document.activeElement).toBe(screen.getByRole('button', { name: 'Before' }).element());
  });

  test('its actions have words, and what has no room for them is in the menu', async () => {
    await page.viewport(1000, 600);
    const names = ['Block', 'Let them book again', 'Delete'];
    const screen = await renderAgainIn(design, <div />);
    for (const placement of ['floating', 'inline'] as const) {
      const actions = names.map((name) => (
        <ToolbarButton key={name} icon={<svg viewBox="0 0 9 9" />}>
          {name}
        </ToolbarButton>
      ));
      /* oxlint-disable no-await-in-loop -- The same page, in another size. */
      await page.viewport(1000, 600);
      await screen.rerender(<Bar placement={placement}>{actions}</Bar>);
      await settleSize();
      const shown = (): string[] =>
        [...slot('bulk-action-bar-actions').querySelectorAll('button')]
          .filter((button) => button.checkVisibility({ visibilityProperty: true }))
          .map((button) => button.textContent ?? '');
      expect(shown(), placement).toEqual(expect.arrayContaining(names));
      await page.viewport(390, 600);
      await settleSize();
      expect(slot('bulk-action-bar').scrollWidth).toBeLessThanOrEqual(slot('bulk-action-bar').clientWidth);
      /* oxlint-enable no-await-in-loop */
    }
  });

  test('what a filter hides is never "all" of what shows', async () => {
    const hidden = { selection: only('a', 'b', 'c'), elsewhere: 1 };
    const screen = await renderAgainIn(design, <Bar {...hidden} total={2} />);
    expect(slot('bulk-action-bar-count').textContent).toBe('Selected: 3. Not in this view: 1');
    await expect.element(screen.getByRole('button', { name: 'Select all 2' })).toBeVisible();
    await screen.rerender(<Bar {...hidden} elsewhere={0} total={3} />);
    expect(slot('bulk-action-bar-count').textContent).toBe('Selected: all 3');
  });

  test('has room for its actions on a phone, in German', async () => {
    await page.viewport(320, 640);
    const onClick = vi.fn();
    const strings = {
      selectedCount: 'Ausgewählt: {count}',
      selectedElsewhere: 'Nicht in dieser Ansicht: {count}',
      selectEverything: 'Alle {count} auswählen',
      clearSelection: 'Auswahl aufheben',
      more: 'Weitere',
    };
    const actions = (
      <>
        <ToolbarButton>Rechnung verschicken</ToolbarButton>
        <ToolbarButton>Kundennummer ändern</ToolbarButton>
        <ToolbarButton onClick={onClick}>Sperren</ToolbarButton>
      </>
    );
    const screen = await renderIn(design, <Bar elsewhere={1204}>{actions}</Bar>, { strings, locale: 'de' });
    await settleSize();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    expect(slot('bulk-action-bar-count').textContent).toBe('Ausgewählt: 2. Nicht in dieser Ansicht: 1.204');
    const words = slot('bulk-action-bar-count').getBoundingClientRect();
    expect(words.right).toBeLessThanOrEqual(312);
    for (const button of slot('bulk-action-bar').querySelectorAll('button')) {
      if (!button.checkVisibility()) continue;
      const { left, right, top, height } = button.getBoundingClientRect();
      expect(left, button.textContent).toBeGreaterThanOrEqual(8);
      expect(right, button.textContent).toBeLessThanOrEqual(312);
      // Nothing lies on it.
      expect(button.contains(document.elementFromPoint((left + right) / 2, top + height / 2))).toBe(true);
    }
    // What has no room is in a menu, and still works.
    await screen.getByRole('button', { name: 'Weitere' }).click();
    await screen.getByRole('menuitem', { name: 'Sperren' }).click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('floats above the end of a list that people scroll, and inline it does not', async () => {
    const list = (placement: 'floating' | 'inline'): React.ReactElement => (
      <div data-testid="list" style={{ height: 200, overflow: 'auto' }}>
        <div style={{ height: 900 }}>Rows</div>
        <BulkActionBar placement={placement} selection={only('a')} total={9} onClear={() => undefined}>
          <ToolbarButton>Block</ToolbarButton>
        </BulkActionBar>
      </div>
    );
    const screen = await renderIn(design, list('floating'));
    const end = (): number => screen.getByTestId('list').element().getBoundingClientRect().bottom;
    expect(slot('bulk-action-bar').dataset['placement']).toBe('floating');
    expect(isInSight(screen.getByRole('button', { name: 'Clear selection' }).element())).toBe(true);
    expect(slot('bulk-action-bar').getBoundingClientRect().bottom).toBeLessThanOrEqual(end() + 1);
    await screen.unmount();
    const other = await renderIn(design, list('inline'));
    expect(slot('bulk-action-bar').getBoundingClientRect().top).toBeGreaterThan(
      other.getByTestId('list').element().getBoundingClientRect().bottom,
    );
  });
});

test('counts all but a few, and passes on what the app gives', async () => {
  const ref = React.createRef<HTMLDivElement>();
  const onSelectAll = vi.fn();
  const screen = await renderIn(
    designs[0]!,
    <Bar
      selection={withIds(everything, ['a', 'b'], false)}
      elsewhere={0}
      onSelectAll={onSelectAll}
      placement="inline"
      ref={ref}
      id="bar"
      className="mine"
      aria-label="Chosen customers"
      aria-labelledby={undefined}
    />,
  );
  const bar = slot('bulk-action-bar');
  expect(slot('bulk-action-bar-count').textContent).toBe('Selected: 4,998');
  expect(ref.current).toBe(bar);
  expect(bar).toHaveAttribute('id', 'bar');
  expect(bar).toHaveClass('mine');
  await expect.element(screen.getByRole('group', { name: 'Chosen customers' })).toBeVisible();
  (screen.getByRole('button', { name: 'Select all 5,000' }).element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(onSelectAll).toHaveBeenCalledTimes(1);
  // The app did not do it, so the button stays.
  await expect.element(screen.getByRole('button', { name: 'Select all 5,000' })).toHaveFocus();
});
