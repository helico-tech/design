import type * as React from 'react';

/** Values as colour. `sequential` goes from little to much, `diverging` goes two ways from a middle. */
export type StepScale = 'diverging' | 'sequential';

export const stepCounts: Readonly<Record<StepScale, number>> = { sequential: 6, diverging: 7 };

export interface StepRange {
  min: number;
  max: number;
  /** Of a `diverging` scale. Both sides have the same length, or half as much would look like as much. */
  middle?: number;
}

/** The edges of the steps, one more than there are steps. */
export function stepEdges(scale: StepScale, { min, max, middle = 0 }: StepRange): number[] {
  const count = stepCounts[scale];
  const reach = Math.max(Math.abs(max - middle), Math.abs(min - middle));
  const [from, to] = scale === 'diverging' ? [middle - reach, middle + reach] : [min, max];
  return Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);
}

/** From 1. `null` for something that is no number: that is no value, and not the lowest one. */
export function stepFor(value: number | null | undefined, scale: StepScale, range: StepRange): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const count = stepCounts[scale];
  const edges = stepEdges(scale, range);
  const [from, to] = [edges[0]!, edges[count]!];
  // All the same: the middle says nothing, and the lowest step says that there is something.
  if (!(to > from)) return scale === 'diverging' ? 4 : 1;
  return Math.min(count, Math.max(1, Math.floor(((value - from) / (to - from)) * count) + 1));
}

/** For the element with the colour. `structure.css` gives it `--ui-step-fill`, `--ui-step-on-fill` and `--ui-step-part`. */
export const stepProps = (
  scale: StepScale,
  step: number | null,
): React.HTMLAttributes<HTMLElement> & { 'data-scale': StepScale; 'data-step': number | undefined } => ({
  'data-scale': scale,
  'data-step': step ?? undefined,
});
