import { expect, test } from 'vitest';
import {
  type Answer,
  archive,
  askArchive,
  facets,
  type Order,
  type Question,
} from '../../apps/showcase/src/data/archive';

const ask = (words: string, chosen: Question['chosen'] = {}, order: Order = 'newest'): Promise<Answer> =>
  askArchive({ words, chosen, order }, 0);

test('there are 5,000 finds, each with a name of its own, and they are the same every time', () => {
  expect(archive).toHaveLength(5000);
  expect(new Set(archive.map(({ id }) => id)).size).toBe(5000);
  expect(facets.find(({ id }) => id === 'ship')?.values).toHaveLength(300);
});

test('every word must fit, and an accent does not matter', async () => {
  const [plain, accents, both] = await Promise.all([ask('krakvik'), ask('Kråkvik'), ask('krakvik storm')]);
  expect(plain.finds.length).toBeGreaterThan(100);
  expect(accents.finds).toEqual(plain.finds);
  expect(both.finds.length).toBeGreaterThan(0);
  expect(both.finds.length).toBeLessThan(plain.finds.length);
});

test('two values of one filter add up, two filters narrow down, and the counts say what comes', async () => {
  const [storm, fog, either, late] = await Promise.all([
    ask('', { weather: ['Storm'] }),
    ask('', { weather: ['Fog'] }),
    ask('', { weather: ['Storm', 'Fog'] }),
    ask('', { weather: ['Storm'], outcome: ['Late'] }),
  ]);
  expect(either.finds).toHaveLength(storm.finds.length + fog.finds.length);
  // Beside a filter that is on stands what another value of it would add.
  expect(storm.counts['weather']?.get('Fog')).toBe(fog.finds.length);
  expect(storm.counts['outcome']?.get('Late')).toBe(late.finds.length);
});

test('it puts the finds in order', async () => {
  const [newest, oldest] = await Promise.all([ask(''), ask('', {}, 'oldest')]);
  expect(newest.finds[0]!.day > newest.finds.at(-1)!.day).toBe(true);
  expect(oldest.finds[0]!.day).toBe(newest.finds.at(-1)!.day);
});

test('without a find it suggests only what gives one, and says it once', async () => {
  const [typo, filtered, impossible] = await Promise.all([
    ask('skarhlom'),
    ask('skarhlom', { weather: ['Storm'] }),
    ask('', { type: ['Story'], weather: ['Storm'] }),
  ]);
  expect(typo.finds).toEqual([]);
  expect(typo.suggestions.map(({ label }) => label)).toEqual(['Search for “Skarholm”', 'Show the whole archive']);
  expect(filtered.suggestions.map(({ label }) => label)).toEqual([
    'Search for “Skarholm”',
    'Search for “Skarholm” without filters',
  ]);
  expect(impossible.finds).toEqual([]);
  expect(impossible.suggestions.map(({ label }) => label)).toEqual(['Show the whole archive']);
  for (const { count } of [...typo.suggestions, ...filtered.suggestions]) expect(count).toBeGreaterThan(0);
});
