import { Combobox } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const ships = Array.from({ length: 5000 }, (_, index) => ({ value: `${index + 1}`, label: `Ship ${index + 1}` }));

describe.each(designs)('The list of options in $id', (design) => {
  test('draws a part of 5,000 options, and more when people go down', async () => {
    await renderIn(design, <Combobox aria-label="Ship" items={ships} defaultOpen />);
    await expect.poll(() => slots('option').length).toBeGreaterThan(50);
    expect(slots('option').length).toBeLessThan(500);
    // A screen reader says how many there are, and not how many are drawn.
    expect(slots('option')[0]!.getAttribute('aria-setsize')).toBe('5000');
    const before = slots('option').length;
    slot('option-list').scrollTop = slot('option-list').scrollHeight;
    await expect.poll(() => slots('option').length).toBeGreaterThan(before);
  });
});
