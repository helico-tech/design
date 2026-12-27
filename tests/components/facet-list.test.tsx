import { FacetList, type FacetListProps } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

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

  test('shows the first ones, and always those that are on', async () => {
    const screen = await renderIn(
      design,
      <FacetList facets={facets} shown={1} defaultValue={{ city: { include: ['Marsk'] } }} />,
    );
    expect(slots('facet-list-label').map((one) => one.textContent)).toEqual(['Veldhaven', 'Marsk']);
    await screen.getByRole('button', { name: 'Show more' }).click();
    expect(slots('facet-list-label')).toHaveLength(3);
  });
});
