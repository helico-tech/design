/*
 * One way to look for words in the whole library: `Combobox`, `CommandPalette` and `Highlight` find the same things. Not
 * `Intl.Collator`: that says whether two texts are the same, and not where one is in the other.
 */

/** Letters that Unicode does not see as a letter with a sign on it, but people who search do. */
const alike: Readonly<Record<string, string>> = {
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  ø: 'o',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  ı: 'i',
};

export interface FoldedText {
  text: string;
  /** Without capitals and signs. */
  folded: string;
  /** For each letter of `folded` where it starts in `text`, and the length of `text` at the end. */
  places: readonly number[];
}

export function foldText(text: string): FoldedText {
  let folded = '';
  const places: number[] = [];
  let place = 0;
  for (const letter of text) {
    const plain = letter
      .toLowerCase()
      .normalize('NFD')
      .replaceAll(/\p{M}/gu, '')
      .replaceAll(/[ßæœøłđðþı]/g, (one) => alike[one] ?? one);
    folded += plain;
    for (let index = 0; index < plain.length; index += 1) places.push(place);
    place += letter.length;
  }
  places.push(text.length);
  return { text, folded, places };
}

const foldedOnes = new WeakMap<object, readonly FoldedText[]>();

/**
 * The texts of an option, made ready once and not for each letter that people type: with thousands of options that is most
 * of the work of a search.
 */
export function foldOnce<Item extends object>(
  item: Item,
  textsOf: (item: Item) => readonly string[],
): readonly FoldedText[] {
  const known = foldedOnes.get(item);
  if (known) return known;
  const texts = textsOf(item).map(foldText);
  foldedOnes.set(item, texts);
  return texts;
}

/** Where something was found, in letters of the text as it is. */
export type TextRange = readonly [start: number, end: number];

export interface Match {
  ranges: readonly TextRange[];
  /** 0 when the text starts with it, 1 when a word does, 2 when it is inside a word. */
  rank: 0 | 1 | 2;
}

export const wordsOf = (query: string): string[] =>
  foldText(query)
    .folded.split(/\s+/)
    .filter((word) => word !== '');

const startsWord = (folded: string, index: number): boolean =>
  index === 0 || !/[\p{L}\p{N}]/u.test(folded.charAt(index - 1));

/** The end of a match. Signs that stand alone after their letter belong to it. */
function endOf({ text, places }: FoldedText, index: number): number {
  let end = places[index] ?? text.length;
  // A letter of two, as in `ß`, is marked as a whole.
  if (index > 0 && places[index - 1] === end) end = places.slice(index).find((place) => place > end) ?? text.length;
  while (end < text.length && /\p{M}/u.test(text.charAt(end))) end += 1;
  return end;
}

/** `null` when one of the words is not in the text. All places where they are, without overlap, from start to end. */
export function matchWords(text: FoldedText, words: readonly string[]): Match | null {
  const found: [number, number][] = [];
  let rank: 0 | 1 | 2 = 2;
  for (const [place, word] of words.entries()) {
    let isFound = false;
    for (let index = text.folded.indexOf(word); index !== -1; index = text.folded.indexOf(word, index + word.length)) {
      isFound = true;
      if (place === 0 && rank > 0 && startsWord(text.folded, index)) rank = index === 0 ? 0 : 1;
      found.push([text.places[index] ?? 0, endOf(text, index + word.length)]);
    }
    if (!isFound) return null;
  }
  const ranges: [number, number][] = [];
  for (const [start, end] of found.toSorted((a, b) => a[0] - b[0])) {
    const last = ranges.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else ranges.push([start, end]);
  }
  return { ranges, rank };
}

/** What is left of a list after a search: first what starts with it. Without words it is the list itself. */
export function searchIn<Item>(
  items: readonly { item: Item; texts: readonly FoldedText[] }[],
  query: string,
): readonly Item[] {
  const words = wordsOf(query);
  if (words.length === 0) return items.map(({ item }) => item);
  return items
    .flatMap(({ item, texts }): { item: Item; rank: number }[] => {
      const [name, ...others] = texts;
      const match = name && matchWords(name, words);
      if (match) return [{ item, rank: match.rank }];
      return others.some((text) => matchWords(text, words)) ? [{ item, rank: 3 }] : [];
    })
    .toSorted((a, b) => a.rank - b.rank)
    .map(({ item }) => item);
}
