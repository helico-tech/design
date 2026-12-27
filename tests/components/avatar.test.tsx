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

  test.each([
    ['Anna Müller (Hamburg)', 'AH'],
    ['“Tij” Transport', 'TT'],
    ['3 ships', '3S'],
    ['???', '?'],
  ])('%s becomes %s, without a bracket or a quote', async (name, initials) => {
    await renderIn(design, <Avatar name={name} />);
    expect(slot('avatar').textContent).toBe(initials);
  });

  test('capitals follow the language of the page', async () => {
    await renderIn(design, <Avatar name="ilker işler" />, { locale: 'tr-TR' });
    expect(slot('avatar').textContent).toBe('İİ');
  });

  test('a picture takes the place of the initials, and people hear the name once', async () => {
    const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>')}`;
    const screen = await renderAgainIn(design, <Avatar name="Tomasz Wilk" src={picture} size="xl" shape="square" />);
    await expect.poll(() => slots('avatar-image')).toHaveLength(1);
    expect(slot('avatar').textContent).toBe('');
    expect(slot('avatar').dataset).toMatchObject({ size: 'xl', shape: 'square' });
    expect(screen.getByRole('img').elements()).toHaveLength(1);
    await screen.rerender(<Avatar name="Tomasz Wilk" />);
    await expect.poll(() => slot('avatar').textContent).toBe('TW');
  });

  test('two people can have the same name, and look alike', async () => {
    const people = ['Jan de Vries', 'Jan de Vries', 'Ines'].map((name) => ({ name, color: 'auto' as const }));
    await renderIn(design, <AvatarGroup label="Crew" people={people} size="lg" shape="square" />);
    // React would warn, and that fails the test.
    expect(slots('avatar')).toHaveLength(3);
    const colors = slots('avatar').map((one) => one.dataset['color']);
    expect(colors[0]).toBe(colors[1]);
    for (const one of slots('avatar')) expect(one.dataset).toMatchObject({ size: 'lg', shape: 'square' });
  });

  test('says how many more in the language of the page', async () => {
    const people = Array.from({ length: 1504 }, (_, place) => ({ name: `Passenger ${place}` }));
    await renderIn(design, <AvatarGroup label="On board" people={people} max={1} />, {
      locale: 'nl-NL',
      strings: { moreItems: 'nog {count}' },
    });
    expect(slots('avatar')).toHaveLength(0);
    expect(slot('avatar-more').textContent).toBe('+1.504nog 1.504');
  });

  test('what an app knows more about people does not end up in the page', async () => {
    const people = ['Ines', 'Tomasz'].map((name, place) => ({ name, id: `${place}`, role: 'captain', hidden: true }));
    const screen = await renderIn(design, <AvatarGroup label="Crew" people={people} />);
    await expect.element(screen.getByRole('img', { name: 'Ines' })).toBeVisible();
    for (const one of slots('avatar')) expect(one.matches('[id], [hidden], [role="captain"]')).toBe(false);
  });

  test.each(['xs', 'sm', 'md', 'lg', 'xl'] as const)('a large number of others is not cut, %s', async (size) => {
    const people = Array.from({ length: 10_003 }, (_, place) => ({ name: `Passenger ${place}` }));
    await renderIn(design, <AvatarGroup label="On board" people={people} max={3} size={size} />, { locale: 'de-DE' });
    const more = slot('avatar-more');
    expect(more.textContent).toContain('+10.001');
    expect(more.scrollWidth).toBeLessThanOrEqual(more.clientWidth);
  });
});
