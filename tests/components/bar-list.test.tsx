import { BarList, type BarListItem } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { cutWords } from '../support/fit';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const items = [
  { id: 'a', label: 'Norvik', value: 40 },
  { id: 'b', label: 'Skarholm', value: 10 },
  { id: 'c', label: 'Tarnby', value: null },
];
const parts = (): string[] => slots('bar-list-bar').map((bar) => bar.style.getPropertyValue('--ui-part'));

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
    expect(parts()).toEqual(['1', '0.25']);
    const [row, bar] = [slots('bar-list-item')[1]!, slots('bar-list-bar')[1]!].map((part) =>
      part.getBoundingClientRect(),
    );
    expect(bar!.width / row!.width).toBeCloseTo(0.25, 1);
    expect(bar!.left).toBeCloseTo(row!.left, 0);
    const more = screen.getByRole('button', { name: 'Show all 3' });
    expect(more.element().getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById(more.element().getAttribute('aria-controls')!)).toBe(slot('bar-list-rows'));
    await more.click();
    expect(slots('bar-list-item')).toHaveLength(3);
    expect(slots('bar-list-item')[2]!.textContent).toContain('No value');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Show fewer' }).element());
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

  test('the whole row is the link, and the buttons in it are their own', async () => {
    const [select, include, exclude] = [vi.fn(), vi.fn(), vi.fn()];
    const linked = items.map((item) => Object.assign({ href: `#${item.id}`, selected: item.id === 'b' }, item));
    const screen = await renderIn(
      design,
      <div style={{ width: 320 }}>
        <BarList label="Routes" items={linked} onSelect={select} onInclude={include} onExclude={exclude} />
      </div>,
    );
    const link = screen.getByRole('link', { name: 'Skarholm' });
    expect(link.element().getAttribute('href')).toBe('#b');
    expect(link.element().getAttribute('aria-current')).toBe('true');
    // On the number, which is far from the words.
    const value = slots('bar-list-value')[1]!.getBoundingClientRect();
    expect(document.elementFromPoint(value.right - 3, value.top + value.height / 2)).toBe(link.element());
    const only = screen.getByRole('button', { name: 'Only Skarholm' });
    expect(only.element().querySelector('[data-icon="include"]')).not.toBeNull();
    await only.click();
    expect(include).toHaveBeenCalledExactlyOnceWith('b');
    await screen.getByRole('button', { name: 'Without Tarnby' }).click();
    expect(exclude).toHaveBeenCalledExactlyOnceWith('c');
    expect(select).not.toHaveBeenCalled();
    (link.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    expect(select).toHaveBeenCalledExactlyOnceWith('b');
    expect(location.hash).toBe('#b');
    history.replaceState(null, '', location.pathname + location.search);
    // The name first, then its two buttons, then the next row.
    await pressTab();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Only Skarholm');
    await pressTab();
    await pressTab();
    expect(document.activeElement?.textContent).toBe('Tarnby');
  });

  test('people hear which one is on, and only when it is a switch', async () => {
    const chosen = items.map((item) => Object.assign({ selected: item.id === 'b' }, item));
    const list = (props: Partial<React.ComponentProps<typeof BarList>>): React.ReactElement => (
      <BarList label="Routes" items={chosen} {...props} />
    );
    const attributes = (name: string, attribute: string): (string | null)[] =>
      slots(name).map((part) => part.getAttribute(attribute));
    const screen = await renderAgainIn(design, list({}));
    expect(attributes('bar-list-item', 'aria-current')).toEqual([null, 'true', null]);
    expect(slots('bar-list-link')).toHaveLength(0);
    await screen.rerender(list({ onSelect: () => undefined }));
    expect(attributes('bar-list-link', 'aria-pressed')).toEqual(['false', 'true', 'false']);
    expect(attributes('bar-list-item', 'aria-current')).toEqual([null, null, null]);
    expect(slots('bar-list-item').map(({ dataset }) => dataset['selected'])).toEqual([undefined, '', undefined]);
    await screen.rerender(list({ onSelect: () => undefined, items }));
    expect(attributes('bar-list-link', 'aria-pressed')).toEqual([null, null, null]);
  });

  test('in a narrow list a name keeps its room, and the buttons can be pressed where the number was', async () => {
    const tell = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 210 }}>
        <BarList
          label="Places"
          items={[{ id: 'web', label: 'Website', value: 8_169_781 }]}
          onInclude={tell}
          onExclude={tell}
        />
      </div>,
    );
    expect(cutWords(slot('bar-list'))).toEqual([]);
    const words = document.createRange();
    words.selectNodeContents(slot('bar-list-label'));
    expect(new Set([...words.getClientRects()].map(({ top }) => Math.round(top))).size).toBe(1);
    await screen.getByRole('button', { name: 'Without Website' }).click();
    expect(tell).toHaveBeenCalledWith('web');
  });

  test('numbers and buttons of all rows stand below each other, also with long words on a phone', async () => {
    const long: BarListItem[] = [
      { id: 'a', label: 'Fahrplanübertragungsfehlerbehandlungsstelle Ostfriesland', value: 1_234_567 },
      { id: 'b', label: 'Kiel', value: 9 },
    ];
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <BarList
          label="Buchungen"
          items={long}
          format={{ style: 'currency', currency: 'EUR' }}
          limit={1}
          onSelect={() => undefined}
          onInclude={() => undefined}
          onExclude={() => undefined}
        />
      </div>,
      { locale: 'de-DE', strings: { showAllItems: 'Alle {count} Verkehrsverbindungen anzeigen' } },
    );
    await userEvent.click(document.querySelector('[data-slot="bar-list-more"] button')!);
    expect(cutWords(slot('bar-list').parentElement!)).toEqual([]);
    const edges = (name: string, side: 'left' | 'right'): number[] => [
      ...new Set(slots(name).map((part) => Math.round(part.getBoundingClientRect()[side]))),
    ];
    expect(edges('bar-list-value', 'right')).toHaveLength(1);
    expect(edges('bar-list-actions', 'left')).toHaveLength(1);
    for (const button of document.querySelectorAll('[data-slot="bar-list-actions"] button')) {
      // 24 px to press, also where a design draws a smaller one.
      const { left, top, width, height } = button.getBoundingClientRect();
      for (const [x, y] of [
        [-11, 0],
        [11, 0],
        [0, -11],
        [0, 11],
      ] as const) {
        const under = document.elementFromPoint(left + width / 2 + x, top + height / 2 + y);
        expect(button.contains(under), `${button.getAttribute('aria-label')} at ${x} ${y}`).toBe(true);
      }
    }
    expect(slots('bar-list-value')[0]!.textContent).toBe('1.234.567,00\u00A0€');
  });

  test('from right to left the bars begin at the right', async () => {
    await renderIn(
      design,
      <div style={{ width: 300 }}>
        <BarList label="Routes" items={items} />
      </div>,
      { direction: 'rtl' },
    );
    const [row, bar] = [slots('bar-list-item')[1]!, slots('bar-list-bar')[1]!].map((part) =>
      part.getBoundingClientRect(),
    );
    expect(bar!.right).toBeCloseTo(row!.right, 0);
    expect(slots('bar-list-value')[1]!.getBoundingClientRect().left).toBeLessThan(row!.left + 40);
  });

  test('without items it says so, and there is no empty list', async () => {
    const screen = await renderIn(design, <BarList label="Routes" items={[]} limit={0} />);
    await expect.element(screen.getByText('No data')).toBeVisible();
    expect(slots('bar-list-rows')).toHaveLength(0);
    expect(document.querySelectorAll('ol, button')).toHaveLength(0);
  });

  test('every other prop arrives, and values that are no amount have no bar', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <BarList
        ref={ref}
        id="routes"
        aria-describedby="help"
        label="Routes"
        max={80}
        items={[
          { id: 'a', label: 'Norvik', value: 40, color: 'teal' },
          { id: 'b', label: 'Lost', value: -5 },
          { id: 'c', label: 'Broken', value: Number.NaN },
          { id: 'd', label: 'Too much', value: 200 },
        ]}
      />,
    );
    expect(parts()).toEqual(['0.5', '0', '0', '1']);
    expect(ref).toHaveBeenCalledWith(slot('bar-list'));
    expect(slot('bar-list').id).toBe('routes');
    expect(slot('bar-list').getAttribute('aria-describedby')).toBe('help');
    expect(slot('bar-list-rows').getAttribute('aria-label')).toBe('Routes');
    expect(slots('bar-list-item').map(({ dataset }) => dataset['color'])).toEqual([
      'teal',
      undefined,
      undefined,
      undefined,
    ]);
  });

  test('negative values show their numbers without bars', async () => {
    const losses = [
      { id: 'a', label: 'Small loss', value: -1 },
      { id: 'b', label: 'Big loss', value: -10 },
    ];
    await renderIn(design, <BarList label="Balances" items={losses} />);
    expect(parts()).toEqual(['0', '0']);
    expect(slots('bar-list-bar').map((bar) => bar.checkVisibility())).toEqual([false, false]);
    expect(slots('bar-list-value').map((value) => value.textContent)).toEqual(['-1', '-10']);
  });

  test('one broken value does not take the bars of the others', async () => {
    await renderIn(design, <BarList label="Routes" items={[...items, { id: 'x', label: 'X', value: Number.NaN }]} />);
    expect(parts()).toEqual(['1', '0.25', '0', '0']);
  });
});
