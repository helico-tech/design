import { Accordion } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

const items = [
  { value: 'late', title: 'What if I am late?', content: 'Take the next one.' },
  { value: 'dog', title: 'My dog?', content: 'On deck 5.' },
  { value: 'bus', title: 'A bus?', content: 'Not today.', disabled: true },
];

describe.each(designs)('Accordion in $id', (design) => {
  test('closes one when another opens, or keeps several', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Accordion items={items} defaultValue={['late']} onValueChange={onValueChange} />,
    );
    await screen.getByRole('button', { name: 'My dog?' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith(['dog']);
    await screen.unmount();
    const several = await renderIn(
      design,
      <Accordion items={items} defaultValue={['late']} multiple onValueChange={onValueChange} />,
    );
    await several.getByRole('button', { name: 'My dog?' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith(['late', 'dog']);
    expect(slots('accordion-item').map((item) => 'open' in item.dataset)).toEqual([true, true, false]);
    await expect.element(several.getByRole('button', { name: 'A bus?' })).toBeDisabled();
  });

  test('its titles are headings', async () => {
    const screen = await renderIn(design, <Accordion items={items} level={2} />);
    await expect.element(screen.getByRole('heading', { level: 2, name: 'My dog?' })).toBeVisible();
  });
});
