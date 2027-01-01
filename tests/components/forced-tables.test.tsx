import { BulkActionBar, FilterBar, only, SavedViews, ToolbarButton } from '@helico-tech/ui';
import { ColumnPicker, DataTable } from '@helico-tech/ui/table';
import type * as React from 'react';
import { beforeEach, describe, expect, test } from 'vitest';
import { commands, server } from 'vitest/browser';
import { packagedDesigns } from '../support/designs';
import { difference, pixels } from '../support/paint';
import { renderIn, settleSize, slot, slots } from '../support/render';

/**
 * Tables and what stands above them in forced colours, which take every background away: a state must also be painted, and
 * not only stand in an attribute. These ask for the looks of a design. Only Chromium paints with these colours.
 */

const nothing = (): void => undefined;
const nameOf = (name: string): string => name;
const names = ['Veldhaven', 'Sundholm'];
const columns = [
  { id: 'name', header: 'Port', size: 120, rowHeader: true, cell: nameOf, sortBy: nameOf },
  { id: 'cars', header: 'Cars', size: 100, cell: () => 48, sortBy: () => 48 },
];
const table = (
  <DataTable
    label="Ports"
    columns={columns}
    rows={names}
    getRowId={nameOf}
    selectable
    defaultSelection={only(names[0]!)}
    current={names[0]}
  />
);
const views = (
  <SavedViews
    views={[
      { id: 'late', label: 'Late' },
      { id: 'all', label: 'All' },
    ]}
    value="late"
    onValueChange={nothing}
  />
);
const filters = (
  <FilterBar
    fields={[{ id: 'name', label: 'Name', kind: 'text' }]}
    value={[{ field: 'name', test: 'contains', values: [] }]}
  />
);
const picker = <ColumnPicker defaultOpen columns={columns} value={{}} onValueChange={nothing} />;

describe.runIf(server.browser === 'chromium').each(packagedDesigns)('forced colours in $id', (design) => {
  beforeEach(() => commands.emulateMedia({ forcedColors: 'active' }));
  const show = (part: React.ReactElement, width = 300): ReturnType<typeof renderIn> =>
    renderIn(design, <div style={{ width, padding: 8 }}>{part}</div>);

  test.each([
    ['table-row', 'data-selected', table],
    ['table-row', 'data-current', table],
    ['saved-views-item', 'data-selected', views],
    ['filter-bar-chip', 'data-invalid', filters],
  ])('show %s with %s', async (name, attribute, part) => {
    await show(part);
    const [one] = slots(name);
    expect(one).toHaveAttribute(attribute);
    // One at a time, or one of them hides that another has no look.
    for (const other of ['data-selected', 'data-current']) if (other !== attribute) one!.removeAttribute(other);
    // Not the box: that one is a component of its own.
    for (const box of slots('data-table-select')) box.style.visibility = 'hidden';
    const on = await pixels(one!);
    one!.removeAttribute(attribute);
    expect(difference(on, await pixels(one!))).toBeGreaterThan(8);
  });

  test.each([
    ['table-head-cell', 'before', table],
    ['table-head-cell', 'after', table],
    ['column-picker-item', 'before', picker],
    ['column-picker-item', 'after', picker],
  ])('show where something lands: %s %s', async (name, edge, part) => {
    // Wide enough for columns beside each other: nobody can move them in a table of blocks.
    await show(part, 640);
    await settleSize();
    const one = slots(name).at(-1)!;
    // The line may lie on the edge of the part, so what is around it is in the picture.
    const around = one.parentElement!;
    const off = await pixels(around);
    one.dataset['target'] = '';
    one.dataset['edge'] = edge;
    expect(difference(off, await pixels(around))).toBeGreaterThan(20);
  });

  test('show where a bar ends that lies on the rows', async () => {
    await show(
      <BulkActionBar selection={only('a')} total={9} onClear={nothing}>
        <ToolbarButton>Block</ToolbarButton>
      </BulkActionBar>,
    );
    const { borderTopStyle, borderTopWidth, outlineStyle } = getComputedStyle(slot('bulk-action-bar'));
    expect((borderTopStyle !== 'none' && borderTopWidth !== '0px') || outlineStyle !== 'none').toBe(true);
  });
});
