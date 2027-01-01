/** Where the piece of one series lies, for each place. `NaN` where it has no value. */
export interface StackedValues {
  from: Float64Array;
  to: Float64Array;
}

/**
 * Lays the values of the series on each other. What is below zero goes down from zero, and never into what is above it. A
 * missing value stays missing: it is no zero, and the others at that place are still drawn.
 */
export function stackValues(lists: readonly ArrayLike<number | null>[]): StackedValues[] {
  const length = Math.max(0, ...lists.map((list) => list.length));
  const up = new Float64Array(length);
  const down = new Float64Array(length);
  return lists.map((list) => {
    const from = new Float64Array(length).fill(Number.NaN);
    const to = new Float64Array(length).fill(Number.NaN);
    for (let index = 0; index < list.length; index += 1) {
      const value = list[index];
      if (value === null || value === undefined || !Number.isFinite(value)) continue;
      const side = value < 0 ? down : up;
      from[index] = side[index]!;
      side[index]! += value;
      to[index] = side[index]!;
    }
    return { from, to };
  });
}
