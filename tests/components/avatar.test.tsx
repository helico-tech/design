import { Avatar, AvatarGroup } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Avatar in $id', (design) => {
  test.each([
    ['Ines Achterberg', 'IA'],
    ['Sofie van den Lindqvist-Børgesen', 'SL'],
    ['ليلى حداد', 'ل'],
    ['Tij', 'T'],
    ['  ', ''],
  ])('%s becomes %s', async (name, initials) => {
    await renderIn(design, <Avatar name={name} />);
    expect(slot('avatar').textContent).toBe(initials);
  });

  test('says the name once, or not at all beside the name', async () => {
    const screen = await renderAgainIn(design, <Avatar name="Ines Achterberg" color="auto" />);
    await expect.element(screen.getByRole('img', { name: 'Ines Achterberg' })).toBeVisible();
    const { color } = slot('avatar').dataset;
    expect(color).not.toBeUndefined();
    await screen.rerender(<Avatar name="Ines Achterberg" color="auto" decorative />);
    expect(slot('avatar').getAttribute('aria-hidden')).toBe('true');
    expect(slot('avatar').dataset['color']).toBe(color);
  });

  test('a picture that is not there leaves the initials', async () => {
    await renderIn(design, <Avatar name="Tomasz Wilk" src="data:image/png;base64,AAAA" />);
    await expect.poll(() => slot('avatar').textContent).toBe('TW');
    expect(slots('avatar-image')).toHaveLength(0);
  });

  test('a group counts who has no room, and never says "1 more"', async () => {
    const people = ['Ines', 'Tomasz', 'Amara', 'Yuki', 'Bram'].map((name) => ({ name }));
    const screen = await renderAgainIn(design, <AvatarGroup label="Crew" people={people} max={4} />);
    await expect.element(screen.getByRole('list', { name: 'Crew' })).toBeVisible();
    expect(slots('avatar')).toHaveLength(3);
    await expect.element(screen.getByText('2 more')).toBeInTheDocument();
    await screen.rerender(<AvatarGroup label="Crew" people={people.slice(0, 4)} max={4} />);
    expect(slots('avatar')).toHaveLength(4);
    expect(slots('avatar-more')).toHaveLength(0);
  });
});
