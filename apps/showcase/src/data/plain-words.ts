const letters: Readonly<Record<string, string>> = { æ: 'ae', ð: 'd', ł: 'l', ø: 'o', ß: 'ss', þ: 'th' };

/** For a search: "krakvik" finds Kråkvik, because not everybody has an å on the keyboard. */
export const plainWords = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .replaceAll(/[æðłøßþ]/g, (letter) => letters[letter] ?? letter)
    .trim();
