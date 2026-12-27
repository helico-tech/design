/**
 * What the CSS of a design may weigh after compression, in bytes. This is the only place with these numbers.
 *
 * A design grows with every component, so its limit grows with it. A component gets a little more than one weighed in the
 * heaviest of the six designs when there were 52 of them. So a new component needs no change here, and one that is too heavy
 * cannot hide.
 */
export const budget = {
  /** The tokens and what every file needs. */
  base: 3600,
  /** What one component adds to the whole. In one file the same words come back, so that is about half of what it is alone. */
  perComponent: 525,
  /** The most for one component in a file of its own. The usual weight is 600 to 1400. */
  alone: 2400,
  /** What is more than one thing. Say why. */
  exceptions: {
    // Six bars and panes, each on a wide window, a narrow one and a phone. The selectors of `fence.ts` are 200 of them.
    'app-shell': 3300,
  } as Readonly<Record<string, number>>,
};

const kilobytes = (bytes: number): string => `${(bytes / 1024).toFixed(1)} kB`;

/** `parts` has the weight of each component in a file of its own, and `total` that of all of them in one. */
export function checkBudget(total: number, parts: ReadonlyMap<string, number>): string[] {
  if (parts.size === 0) return ['There is no component to weigh. Use --budget together with --components.'];
  const problems: string[] = [];
  for (const [name, size] of parts) {
    const most = budget.exceptions[name] ?? budget.alone;
    if (size > most)
      problems.push(`${name}.css is ${kilobytes(size)} after compression, and may be ${kilobytes(most)}`);
  }
  const most = budget.base + parts.size * budget.perComponent;
  if (total > most) {
    const heaviest = [...parts].toSorted(([, a], [, b]) => b - a).slice(0, 5);
    problems.push(
      `All ${parts.size} components together are ${kilobytes(total)} after compression, and may be ${kilobytes(most)}. ` +
        `The heaviest: ${heaviest.map(([name, size]) => `${name} ${kilobytes(size)}`).join(', ')}`,
    );
  }
  return problems;
}
