import { Heading } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Heading in $id', (design) => {
  test('its size does not change its level', async () => {
    const screen = await renderIn(
      design,
      <Heading level={3} size="display">
        Winter
      </Heading>,
    );
    await expect.element(screen.getByRole('heading', { level: 3, name: 'Winter' })).toBeVisible();
    expect(slot('heading').dataset['size']).toBe('display');
  });

  test('is a link to itself when it has a place in the address', async () => {
    const screen = await renderAgainIn(
      design,
      <Heading id="winter" anchor>
        Winter
      </Heading>,
    );
    await expect.element(screen.getByRole('link', { name: 'Winter' })).toHaveAttribute('href', '#winter');
    await screen.rerender(<Heading anchor>Winter</Heading>);
    expect(slots('heading-anchor')).toHaveLength(0);
  });
});
