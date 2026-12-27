import { BulletList } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

describe.each(designs)('BulletList in $id', (design) => {
  test('is a list, and counts from where it is told', async () => {
    const screen = await renderIn(
      design,
      <BulletList marker="number" start={9} items={['Look', <BulletList key="" items={['At the wind']} />]} />,
    );
    expect(screen.getByRole('list').elements()).toHaveLength(2);
    expect(slots('bullet-list')[0]!.tagName).toBe('OL');
    const texts = slots('bullet-list-content').slice(0, 2);
    expect(texts[0]!.getBoundingClientRect().left).toBe(texts[1]!.getBoundingClientRect().left);
    expect(slots('bullet-list-marker').map((marker) => marker.textContent)).toEqual(['9.', '10.', '']);
  });
});
