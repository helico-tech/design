import { expect, test } from 'vitest';
import { matchesKeys, showKeys } from '../../packages/ui/src/core/keys.ts';
import { foldText, matchWords, searchIn, wordsOf } from '../../packages/ui/src/core/match.ts';
import { pageNumbers } from '../../packages/ui/src/core/page-numbers.ts';
import { englishStrings } from '../../packages/ui/src/design/strings.ts';

const found = (text: string, query: string): string[] | null => {
  const match = matchWords(foldText(text), wordsOf(query));
  return match && match.ranges.map(([start, end]) => text.slice(start, end));
};

test('finds words with other capitals and signs, and marks the letters as they are', () => {
  expect(found('Kråkvik', 'krak')).toEqual(['Kråk']);
  expect(found('KRAKVIK', 'kråk')).toEqual(['KRAK']);
  // The same letter written as two: a letter and a ring.
  expect(found('Kra\u030Akvik', 'KRÅK')).toEqual(['Kra\u030Ak']);
  expect(found('Straße', 'strass')).toEqual(['Straß']);
  expect(found('Ærøskøbing', 'aero')).toEqual(['Ærø']);
  expect(found('Łódź', 'lodz')).toEqual(['Łódź']);
  expect(found('🚢 Meridiaan', 'meri')).toEqual(['Meri']);
});

test('wants every word, in any order, and joins what overlaps', () => {
  expect(found('The harbour behind the lighthouse', 'light harb')).toEqual(['harb', 'light']);
  expect(found('The harbour', 'harbour quay')).toBeNull();
  expect(found('Meridiaan', 'meri ridi')).toEqual(['Meridi']);
  expect(found('Banana', 'an')).toEqual(['anan']);
  // Letters with a meaning in a search pattern are only letters.
  expect(found('Berth (2)', '(2')).toEqual(['(2']);
});

test('shows first what starts with the words', () => {
  const list = ['Oosterbaai', 'North baai', 'Baaiburg', 'Sundholm'].map((item) => ({ item, texts: [foldText(item)] }));
  expect(searchIn(list, 'baai')).toEqual(['Baaiburg', 'North baai', 'Oosterbaai']);
  expect(searchIn(list, ' ')).toHaveLength(4);
});

test('searches 5,000 names in less time than a frame has, on a slow computer', () => {
  const list = Array.from({ length: 5000 }, (_, index) => ({ item: index, texts: [foldText(`Zilvermeeuw ${index}`)] }));
  const start = performance.now();
  expect(searchIn(list, 'meeuw 499')).toHaveLength(15);
  expect(performance.now() - start).toBeLessThan(100);
});

test('writes keys as they are on the keyboard', () => {
  const on = (keys: string): string[] =>
    (['apple', 'other'] as const).map((platform) => {
      const { keys: caps, joint } = showKeys(keys, platform, englishStrings);
      return caps.join(joint);
    });
  expect(on('Mod+K')).toEqual(['⌘K', 'Ctrl+K']);
  expect(on('Mod+Shift+p')).toEqual(['⇧⌘P', 'Ctrl+Shift+P']);
  expect(on('Alt+Delete')).toEqual(['⌥⌦', 'Alt+Delete']);
  expect(on('Escape')).toEqual(['esc', 'Esc']);
  expect(on('?')).toEqual(['?', '?']);
  expect(on('Mod++')).toEqual(['⌘+', 'Ctrl++']);
  // What an app wrote for one system stays.
  expect(on('⌘⇧P')).toEqual(['⌘⇧P', '⌘⇧P']);
  expect(on('Ctrl+Shift+K')).toEqual(['Ctrl+Shift+K', 'Ctrl+Shift+K']);
  expect(showKeys('Mod+Alt+K', 'apple', englishStrings).spoken).toBe('Option Command K');
});

test('knows whether keys were pressed', () => {
  const press = (key: string, held: Partial<KeyboardEvent> = {}): KeyboardEvent =>
    ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...held }) as KeyboardEvent;
  expect(matchesKeys(press('k', { metaKey: true }), 'Mod+K', 'apple')).toBe(true);
  expect(matchesKeys(press('k', { ctrlKey: true }), 'Mod+K', 'apple')).toBe(false);
  expect(matchesKeys(press('K', { ctrlKey: true }), 'Mod+K', 'other')).toBe(true);
  expect(matchesKeys(press('k', { ctrlKey: true, shiftKey: true }), 'Mod+K', 'other')).toBe(false);
  expect(matchesKeys(press('?', { shiftKey: true }), '?', 'other')).toBe(true);
  expect(matchesKeys(press('ArrowUp'), 'Up', 'other')).toBe(true);
});

test('keeps the row of page numbers as long as it was', () => {
  expect(pageNumbers(1, 1)).toEqual([1]);
  expect(pageNumbers(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(pageNumbers(1, 20)).toEqual([1, 2, 3, 4, 5, 'gap-end', 20]);
  expect(pageNumbers(10, 20)).toEqual([1, 'gap-start', 9, 10, 11, 'gap-end', 20]);
  expect(pageNumbers(20, 20)).toEqual([1, 'gap-start', 16, 17, 18, 19, 20]);
  for (let page = 1; page <= 20; page += 1) {
    expect(pageNumbers(page, 20)).toHaveLength(7);
    expect(pageNumbers(page, 20)).toContain(page);
  }
});
