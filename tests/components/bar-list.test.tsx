import { BarList } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

const items = [
  { id: 'a', label: 'Norvik', value: 40 },
  { id: 'b', label: 'Skarholm', value: 10 },
  { id: 'c', label: 'Tarnby', value: null },
];

function Filter({ tell }: { tell: (id: string) => void }): React.ReactElement {
  const [left, setLeft] = React.useState(items);
  return (
    <BarList
      label="Routes"
      items={left}
      onSelect={tell}
      onExclude={(id) => setLeft((before) => before.filter((item) => item.id !== id))}
    />
  );
}

describe.each(designs)('BarList in $id', (design) => {
  test('a bar is as long as its value, and the rest comes with a button', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 300 }}>
        <BarList label="Routes" items={items} limit={2} />
      </div>,
    );
    const parts = slots('bar-list-bar').map((bar) => bar.style.getPropertyValue('--ui-part'));
    expect(parts).toEqual(['1', '0.25']);
    await screen.getByRole('button', { name: 'Show all 3' }).click();
    expect(slots('bar-list-item')).toHaveLength(3);
    expect(slots('bar-list-item')[2]!.textContent).toContain('No value');
    await screen.getByRole('button', { name: 'Show fewer' }).click();
    expect(slots('bar-list-item')).toHaveLength(2);
  });

  test('a row can be pressed, and the focus stays in the list when a row goes', async () => {
    const tell = vi.fn();
    const screen = await renderIn(
      design,
      <main>
        <Filter tell={tell} />
      </main>,
    );
    await screen.getByRole('button', { name: 'Skarholm', exact: true }).click();
    expect(tell).toHaveBeenCalledExactlyOnceWith('b');
    screen.getByRole('button', { name: 'Without Norvik' }).element().focus();
    await userEvent.keyboard('{Enter}');
    expect(slots('bar-list-item')).toHaveLength(2);
    await vi.waitFor(() => expect(slots('bar-list')[0]!.contains(document.activeElement)).toBe(true));
    expect(tell).toHaveBeenCalledOnce();
  });
});
