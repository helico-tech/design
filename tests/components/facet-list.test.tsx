import { DesignProvider, FacetList, type FacetListProps } from '@helico-tech/ui';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const facets: FacetListProps['facets'] = [
  {
    id: 'city',
    label: 'City',
    values: ['Veldhaven', 'Sundholm', 'Marsk'].map((label, index) => ({ value: label, label, count: 30 - index })),
  },
];

describe.each(designs)('FacetList in $id', (design) => {
  test('keeps some and leaves some out, with a press and with = and -', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <FacetList facets={facets} onValueChange={onValueChange} />);
    await screen.getByRole('checkbox', { name: 'Veldhaven' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith({ city: { include: ['Veldhaven'] } });
    await userEvent.keyboard('-');
    expect(onValueChange).toHaveBeenLastCalledWith({ city: { exclude: ['Veldhaven'] } });
    await screen.getByRole('button', { name: 'Not Sundholm' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith({ city: { exclude: ['Veldhaven', 'Sundholm'] } });
    await userEvent.keyboard('=');
    await userEvent.keyboard('=');
    expect(onValueChange).toHaveBeenLastCalledWith({ city: { exclude: ['Veldhaven'] } });
  });

  test('has all counts in one column, also of a value that is left out', async () => {
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <FacetList facets={facets} defaultValue={{ city: { include: ['Veldhaven'], exclude: ['Marsk'] } }} />
      </div>,
    );
    const ends = slots('facet-list-count').map((count) => Math.round(count.getBoundingClientRect().right));
    expect(new Set(ends).size, ends.join(', ')).toBe(1);
  });

  test('shows the first ones, and always those that are on', async () => {
    const screen = await renderIn(
      design,
      <FacetList facets={facets} shown={1} defaultValue={{ city: { include: ['Marsk'] } }} />,
    );
    expect(slots('facet-list-label').map((one) => one.textContent)).toEqual(['Veldhaven', 'Marsk']);
    await screen.getByRole('button', { name: 'Show more' }).click();
    expect(slots('facet-list-label')).toHaveLength(3);
  });

  test('keeps words, counts and buttons in 240 pixels with German words and wide letters', async () => {
    const long = ['Donaudampfschifffahrtsgesellschaftskapitän', 'Rechtsschutzversicherungsgesellschaften'];
    await renderIn(
      design,
      <div style={{ width: 240, letterSpacing: '0.1em' }}>
        <FacetList
          facets={[
            {
              id: 'a',
              label: 'Geschwindigkeitsbegrenzungen',
              values: long.map((label) => ({ value: label, label, count: 1234567 })),
            },
          ]}
        />
      </div>,
    );
    for (const row of slots('facet-list-value')) {
      expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(241);
      for (const name of ['label', 'count', 'exclude']) {
        const part = row.querySelector(`[data-slot="facet-list-${name}"]`)!.getBoundingClientRect();
        expect(part.right, name).toBeLessThanOrEqual(241);
        expect(part.width, name).toBeGreaterThan(10);
      }
    }
    const title = slot('facet-list-title');
    expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth + 1);
  });
});

describe('FacetList', () => {
  const plain = designs.at(-1)!;
  const labels = (): (string | null)[] => slots('facet-list-label').map((one) => one.textContent);

  test('does not take a value away from the focus when people take their choice back', async () => {
    const screen = await renderIn(
      plain,
      <FacetList facets={facets} shown={1} defaultValue={{ city: { include: ['Marsk'] } }} />,
    );
    const box = screen.getByRole('checkbox', { name: 'Marsk' });
    await box.click();
    await expect.element(box).not.toBeChecked();
    expect(labels()).toEqual(['Veldhaven', 'Marsk']);
    expect(document.activeElement).toBe(box.element());
  });

  test('goes on at the next value when the new counts have no place for the one that people pressed', async () => {
    const [city] = facets;
    const screen = await renderAgainIn(plain, <FacetList facets={facets} />);
    await screen.getByRole('button', { name: 'Not Sundholm' }).click();
    const left = { ...city!, values: city!.values.filter(({ value }) => value !== 'Sundholm') };
    await screen.rerender(<FacetList facets={[left]} />);
    await expect.poll(() => document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Marsk' }).element());
  });

  test('has no "Show more" that shows nothing more, and shows less again', async () => {
    const screen = await renderAgainIn(
      plain,
      <FacetList facets={facets} shown={1} defaultValue={{ city: { include: ['Marsk'], exclude: ['Sundholm'] } }} />,
    );
    expect(labels()).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Show more' }).elements()).toHaveLength(0);
    await screen.unmount();
    const other = await renderIn(plain, <FacetList facets={facets} shown={2} />);
    await other.getByRole('button', { name: 'Show more' }).click();
    const less = other.getByRole('button', { name: 'Show less' });
    await expect.element(less).toHaveAttribute('aria-expanded', 'true');
    await less.click();
    expect(labels()).toEqual(['Veldhaven', 'Sundholm']);
  });

  test('changes only what the app changes', async () => {
    const onValueChange = vi.fn();
    const props = { facets, onValueChange };
    const screen = await renderAgainIn(plain, <FacetList {...props} value={{ other: { include: ['x'] } }} />);
    await screen.getByRole('checkbox', { name: 'Marsk' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith({ other: { include: ['x'] }, city: { include: ['Marsk'] } });
    await expect.element(screen.getByRole('checkbox', { name: 'Marsk' })).not.toBeChecked();
    await screen.rerender(<FacetList {...props} value={{ city: { exclude: ['Marsk'] } }} />);
    const [, , row] = slots('facet-list-value');
    expect(row!.dataset).toMatchObject({ struck: '' });
    expect(row!.querySelector('s')!.textContent).toBe('Marsk');
    await expect.element(screen.getByRole('button', { name: 'Not Marsk' })).toHaveAttribute('aria-pressed', 'true');
    await screen.getByRole('button', { name: 'Not Marsk' }).click();
    // A facet that asks for nothing is not in the value.
    expect(onValueChange).toHaveBeenLastCalledWith({});
  });

  test('looks in the words without accents, and says when nothing has them', async () => {
    const values = ['Veldhaven', 'Øster', 'Kråkvik'].map((label) => ({ value: label, label }));
    const screen = await renderIn(
      plain,
      <FacetList facets={[{ id: 'city', label: 'City', values, searchable: true }]} />,
    );
    const field = screen.getByRole('searchbox', { name: 'City' });
    await field.fill('krak');
    expect(labels()).toEqual(['Kråkvik']);
    await field.fill('zz');
    expect(labels()).toEqual([]);
    await expect.element(screen.getByText('Nothing found for “zz”')).toBeVisible();
    // - and = are letters there.
    await field.fill('');
    await userEvent.keyboard('-');
    expect((field.element() as HTMLInputElement).value).toBe('-');
  });

  test('shows how many there are, how large that is, and what is not known now', async () => {
    const values = [
      { value: 'a', label: 'A', count: 2000 },
      { value: 'b', label: 'B', count: 500 },
      { value: 'c', label: 'C', count: 0 },
      { value: 'd', label: 'D', count: null },
      { value: 'e', label: 'E' },
    ];
    const screen = await renderIn(
      plain,
      <div style={{ width: 400 }}>
        <FacetList facets={[{ id: 'x', label: 'X', values, loading: true }]} />
      </div>,
      { locale: 'de-DE' },
    );
    expect(slots('facet-list-count').map((one) => one.textContent)).toEqual(['2.000', '500', '0', '–']);
    const [largest, quarter, none] = slots('facet-list-bar').map((bar) => bar.getBoundingClientRect().width);
    expect(quarter! / largest!).toBeCloseTo(0.25, 1);
    expect(none).toBe(0);
    const rows = slots('facet-list-value');
    expect(rows.map((row) => row.dataset['disabled'])).toEqual([undefined, undefined, '', undefined, undefined]);
    await expect.element(screen.getByRole('group', { name: 'X' })).toHaveAttribute('aria-busy', 'true');
    expect(slot('facet-list-group').dataset['loading']).toBe('');
    // The number is said with the box, and what has 0 can still be chosen.
    const box = screen.getByRole('checkbox', { name: 'C' });
    expect(document.querySelector(`#${CSS.escape(box.element().getAttribute('aria-describedby')!)}`)!.textContent).toBe(
      '0',
    );
    await box.click();
    expect(rows[2]!.dataset['selected']).toBe('');
    expect(rows[2]!.dataset['disabled']).toBeUndefined();
  });

  test('works with the keys alone', async () => {
    const onValueChange = vi.fn();
    await renderIn(plain, <FacetList facets={facets} onValueChange={onValueChange} />);
    await pressTab();
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith({ city: { include: ['Veldhaven'] } });
    await pressTab();
    await userEvent.keyboard('{Enter}');
    expect(onValueChange).toHaveBeenLastCalledWith({ city: { exclude: ['Veldhaven'] } });
    onValueChange.mockClear();
    // These belong to the browser: smaller and larger letters.
    await userEvent.keyboard('{Control>}-{/Control}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('passes on what the app gives, and has no style in the HTML of a server', async () => {
    const ref = vi.fn();
    await renderIn(plain, <FacetList facets={facets} ref={ref} id="facets" aria-label="Filters" />);
    expect(ref).toHaveBeenCalledWith(slot('facet-list'));
    expect(slot('facet-list')).toMatchObject({ id: 'facets', ariaLabel: 'Filters' });
    const html = renderToString(
      <DesignProvider design={plain}>
        <FacetList facets={facets} />
      </DesignProvider>,
    );
    expect(html).toContain('Veldhaven');
    expect(html).not.toMatch(/data-slot="facet[^>]*style=/);
  });
});
