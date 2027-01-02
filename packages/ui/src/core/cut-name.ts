/** So many letters fit beside each other in the smallest tile. */
const longest = 12;
/** Letters that join their neighbours get another shape where a name is taken apart. */
const joined = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Nko}]/u;

/**
 * The names of files often differ only at the end: "Mooring winch 0001.svg" and "Mooring winch 0002.svg". So where there is no
 * room a name loses its middle: `start` can be cut off, and `end` stays. That is the extension with the last words before it, or
 * with a part of the last word when that is long. Together they are the name. A short name has no `end`.
 */
export function cutName(name: string): { start: string; end: string } {
  const whole = { start: name, end: '' };
  if (name.length <= longest) return whole;
  const extension = /(?<=.)\.[\p{L}\p{N}]{1,12}$/u.exec(name)?.[0] ?? '';
  const stem = name.slice(0, name.length - extension.length);
  const from = stem.length - Math.max(4, longest - extension.length);
  if (from <= 0) return whole;
  // One letter further, for a space right before it.
  const word = /(?<=[\s\p{P}])[^\s\p{P}]/u.exec(stem.slice(from - 1));
  let place = word && word.index > 0 ? from - 1 + word.index : from;
  if (!word && joined.test(stem.slice(from - 1))) place = stem.length;
  // Not within a letter of two parts, or before the accent of one.
  while (place < stem.length && /^[\p{M}\u200D\uDC00-\uDFFF]/u.test(stem.slice(place))) place += 1;
  return place === name.length ? whole : { start: name.slice(0, place), end: name.slice(place) };
}
