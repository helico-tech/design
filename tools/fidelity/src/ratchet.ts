import { axes, type Errors } from './score.ts';

export interface Entry {
  /** Hash of the native picture. */
  ref: string;
  score: number;
  errors: Errors;
}
export type Entries = Record<string, Entry>;

export interface Verdict {
  drops: string[];
  gains: string[];
  /** The native picture is another one, so the old score says nothing. */
  changed: string[];
  /** What the file should hold: never a lower score than before. */
  next: Entries;
}

/** Small enough to notice a wrong colour, large enough for a rounding in the renderer. */
const slack = { score: 0.25, box: 0.25, radius: 0.3, fill: 0.1, detail: 0.05, edge: 0.01 } as const;

/** Scores never drop, and neither does one axis behind a better total. */
export function ratchet(before: Entries, now: Entries, { partial = false } = {}): Verdict {
  const verdict: Verdict = { drops: [], gains: [], changed: [], next: { ...before } };
  for (const [key, old] of Object.entries(before)) {
    const entry = now[key];
    if (!entry) {
      if (!partial) verdict.drops.push(`${key}: the case is gone (it had ${old.score})`);
    } else if (entry.ref !== old.ref) verdict.changed.push(key);
    else {
      if (entry.score < old.score - slack.score) verdict.drops.push(`${key}: ${old.score} -> ${entry.score}`);
      for (const axis of axes) {
        if (entry.errors[axis] > old.errors[axis] + slack[axis]) {
          verdict.drops.push(`${key}: the error in ${axis} went from ${old.errors[axis]} to ${entry.errors[axis]}`);
        }
      }
    }
  }
  for (const [key, entry] of Object.entries(now)) {
    const old = before[key];
    if (old?.ref === entry.ref && entry.score <= old.score) continue;
    if (old?.ref === entry.ref || !old) verdict.gains.push(key);
    verdict.next[key] = entry;
  }
  return verdict;
}
