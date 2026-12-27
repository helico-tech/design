import { FacetList, only } from '@helico-tech/ui';
import { List } from '@helico-tech/ui/list';
import { SplitView } from '@helico-tech/ui/split-view';
import { SortableList, Tree } from '@helico-tech/ui/tree';
import type * as React from 'react';
import { beforeEach, describe, expect, test } from 'vitest';
import { commands, server } from 'vitest/browser';
import { packagedDesigns } from '../support/designs';
import { difference, pixels } from '../support/paint';
import { renderIn, slot, slots } from '../support/render';

/**
 * Lists, trees and panes in forced colours, which take every background away. The page says the state in its attributes, and
 * here it must also be painted: each part is painted with its attribute and without it, and must differ. These ask for the
 * looks of a design. Only Chromium paints with these colours.
 */

const nameOf = (name: string): string => name;
const nothing = (): void => undefined;
const names = ['Veldhaven', 'Sundholm'];
const rows = { label: 'Ports', items: names, getKey: nameOf };
const list = (
  <List
    {...rows}
    renderItem={(title) => ({ title, unread: title === names[0] })}
    selectionMode="single"
    defaultSelection={only(names[0]!)}
    current={names[0]}
  />
);
const tree = (
  <Tree
    {...rows}
    getName={nameOf}
    getChildren={() => null}
    renderItem={(title) => ({ title })}
    selectionMode="single"
    defaultSelection={only(names[0]!)}
    current={names[0]}
    onMove={nothing}
  />
);
const sortable = (
  <SortableList
    aria-label="Ports"
    items={names}
    getKey={nameOf}
    getName={nameOf}
    renderItem={nameOf}
    onReorder={nothing}
  />
);

describe.runIf(server.browser === 'chromium').each(packagedDesigns)('forced colours in $id', (design) => {
  beforeEach(() => commands.emulateMedia({ forcedColors: 'active' }));
  const show = (part: React.ReactElement): ReturnType<typeof renderIn> =>
    renderIn(design, <div style={{ width: 300, padding: 8 }}>{part}</div>);

  test.each([
    ['list-item', 'data-selected', list],
    ['list-item', 'data-current', list],
    ['list-item', 'data-unread', list],
    ['tree-item', 'data-selected', tree],
    ['tree-item', 'data-current', tree],
  ])('show %s with %s', async (name, attribute, part) => {
    await show(part);
    const row = slots(name)[0]!;
    // One at a time, or one of them hides that another has no look.
    for (const other of ['data-selected', 'data-current', 'data-unread'])
      if (other !== attribute) row.removeAttribute(other);
    const on = await pixels(row);
    row.removeAttribute(attribute);
    expect(difference(on, await pixels(row))).toBeGreaterThan(8);
  });

  test.each([
    ['tree-item', 'before', tree],
    ['tree-item', 'after', tree],
    ['tree-item', 'inside', tree],
    ['sortable-list-item', 'before', sortable],
    ['sortable-list-item', 'after', sortable],
  ])('show where something lands: %s %s', async (name, edge, part) => {
    await show(part);
    // Not the one that is chosen: it can have the same frame.
    const [, row] = slots(name);
    // The line may lie on the edge of the row, so the list around it is in the picture.
    const around = row!.closest<HTMLElement>('[style]')!;
    const off = await pixels(around);
    row!.dataset['target'] = '';
    row!.dataset['edge'] = edge;
    expect(difference(off, await pixels(around))).toBeGreaterThan(20);
  });

  test('show how large the count of a value is', async () => {
    const values = ['Veldhaven', 'Marsk'].map((label, index) => ({ value: label, label, count: 100 - index * 75 }));
    await show(<FacetList facets={[{ id: 'port', label: 'Port', values }]} />);
    const [bar] = slots('facet-list-bar');
    const row = bar!.closest<HTMLElement>('li')!;
    const on = await pixels(row);
    bar!.style.display = 'none';
    expect(difference(on, await pixels(row))).toBeGreaterThan(20);
  });

  test('show the line between two panes', async () => {
    await show(
      <div style={{ height: 120 }}>
        <SplitView
          orientation="vertical"
          panes={[
            { id: 'a', label: 'A', children: '' },
            { id: 'b', label: 'B', size: 'sm', children: '' },
          ]}
          defaultLayout={{ sizes: { b: 40 } }}
        />
      </div>,
    );
    const on = await pixels(slot('split-view'));
    slot('split-view-divider').style.visibility = 'hidden';
    expect(difference(on, await pixels(slot('split-view')))).toBeGreaterThan(100);
  });
});
