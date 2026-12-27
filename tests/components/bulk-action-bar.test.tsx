import { BulkActionBar, everything, type IdSet, nothing, only, ToolbarButton } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

function Bar(): React.ReactElement {
  const [selection, setSelection] = React.useState<IdSet>(only('a', 'b'));
  return (
    <main>
      <button type="button">Before</button>
      <BulkActionBar
        selection={selection}
        total={5000}
        elsewhere={1}
        onClear={() => setSelection(nothing)}
        onSelectAll={() => setSelection(everything)}
      >
        <ToolbarButton>Block</ToolbarButton>
      </BulkActionBar>
    </main>
  );
}

describe.each(designs)('BulkActionBar in $id', (design) => {
  test('says how many, chooses all, and leaves the focus somewhere when it goes', async () => {
    const screen = await renderIn(design, <Bar />);
    expect(slot('bulk-action-bar-count').textContent).toBe('Selected: 2. Not in this view: 1');
    await screen.getByRole('button', { name: 'Select all 5,000' }).click();
    expect(slot('bulk-action-bar-count').textContent).toContain('all 5,000');
    await screen.getByRole('button', { name: 'Clear selection' }).click();
    expect(slots('bulk-action-bar')).toHaveLength(0);
    await expect.poll(() => document.activeElement).toBe(screen.getByRole('button', { name: 'Before' }).element());
  });
});
