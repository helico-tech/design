/** Where a line stops, in the list of `pickPoints`. */
export const lineBreak = -1;

export interface PointRange {
  /** From where to where the plot shows, in the unit of `xs`. */
  from: number;
  to: number;
  /** How many pixels wide it is. */
  columns: number;
  /** Two points further apart than this have something missing between them. Without it only a missing value is a gap. */
  maxStep?: number;
}

const isNumber = (value: number | null | undefined): value is number =>
  value !== null && value !== undefined && Number.isFinite(value);

/** The first index with `xs[index] >= x`, or the length. `xs` goes up. */
export function firstFrom(xs: ArrayLike<number>, x: number): number {
  let low = 0;
  let high = xs.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (xs[middle]! < x) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The index of the x that is nearest. `null` without any. */
export function nearestTo(xs: ArrayLike<number>, x: number): number | null {
  if (xs.length === 0) return null;
  const after = firstFrom(xs, x);
  if (after === 0) return 0;
  if (after === xs.length) return xs.length - 1;
  return xs[after]! - x < x - xs[after - 1]! ? after : after - 1;
}

/**
 * Which points a line needs, as indices, with `lineBreak` where something is missing. Of each pixel column it takes the first,
 * the lowest, the highest and the last point. So the work of the browser depends on the width of the chart and not on the
 * amount of data, a single peak always shows, and the picture is that of all points. It never makes an average.
 *
 * The points just outside the plot are in it, or the line would begin and end inside.
 */
export function pickPoints(
  xs: ArrayLike<number>,
  ys: ArrayLike<number | null>,
  { from, to, columns, maxStep = Number.POSITIVE_INFINITY }: PointRange,
): number[] {
  const start = Math.max(0, firstFrom(xs, from) - 1);
  const end = Math.min(Math.min(xs.length, ys.length) - 1, firstFrom(xs, to));
  const picked: number[] = [];
  const scale = columns / (to - from);
  // Below this nothing can be left out.
  const takesAll = !(scale > 0 && Number.isFinite(scale)) || end - start + 1 <= columns * 2;

  let column = Number.NaN;
  let first = lineBreak;
  let low = lineBreak;
  let high = lineBreak;
  let last = lineBreak;
  const flush = (): void => {
    if (first === lineBreak) return;
    const [near, far] = low < high ? [low, high] : [high, low];
    picked.push(first);
    if (near !== first) picked.push(near);
    if (far !== near && far !== first) picked.push(far);
    if (last !== far && last !== first) picked.push(last);
    first = lineBreak;
  };
  const stop = (): void => {
    flush();
    if (picked.length > 0 && picked.at(-1) !== lineBreak) picked.push(lineBreak);
  };

  for (let index = start; index <= end; index += 1) {
    const y = ys[index];
    if (!isNumber(y)) {
      stop();
      continue;
    }
    if (last !== lineBreak && xs[index]! - xs[last]! > maxStep) stop();
    if (takesAll) {
      picked.push(index);
      last = index;
      continue;
    }
    const own = Math.floor((xs[index]! - from) * scale);
    if (own !== column || first === lineBreak) {
      flush();
      column = own;
      first = index;
      low = index;
      high = index;
    } else {
      if (y < ys[low]!) low = index;
      if (y > ys[high]!) high = index;
    }
    last = index;
  }
  if (!takesAll) flush();
  if (picked.at(-1) === lineBreak) picked.pop();
  return picked;
}

/** `pickPoints` in pieces without a gap. */
export function piecesOf(picked: readonly number[]): number[][] {
  const pieces: number[][] = [];
  let piece: number[] = [];
  for (const index of picked) {
    if (index !== lineBreak) {
      piece.push(index);
      continue;
    }
    pieces.push(piece);
    piece = [];
  }
  if (piece.length > 0) pieces.push(piece);
  return pieces;
}

/** Smallest and largest of all that is a number. `null` when nothing is. */
export function extentOf(...lists: readonly ArrayLike<number | null>[]): [min: number, max: number] | null {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const list of lists) {
    for (let index = 0; index < list.length; index += 1) {
      const value = list[index];
      if (!isNumber(value)) continue;
      if (value < min) min = value;
      if (value > max) max = value;
    }
  }
  return min <= max ? [min, max] : null;
}
