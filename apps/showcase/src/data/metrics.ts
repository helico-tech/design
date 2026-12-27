/** Invented numbers of the booking service of the ferry company, the same at every visit. */

/** From 0 to 1. The same seed gives the same numbers, or no two pictures would be alike. */
export function numbersFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

const hour = 3_600_000;
export const metricsEnd: number = Date.UTC(2026, 11, 27, 9);

export interface MetricSeries {
  id: string;
  label: string;
  values: (number | null)[];
}

/** One value for each step, with a day that goes up and down, some noise and some peaks. */
export function makeMetrics(
  labels: readonly string[],
  count: number,
  step: number = hour,
): { times: number[]; series: MetricSeries[] } {
  const times = Array.from({ length: count }, (_, index) => metricsEnd - (count - 1 - index) * step);
  const series = labels.map((label, row) => {
    const next = numbersFrom(row * 101 + 7);
    const base = 40 + row * 26;
    const values = times.map((time) => {
      const wave = 1 + 0.45 * Math.sin((time / (24 * hour)) * Math.PI * 2 + row);
      const peak = next() > 0.992 ? 2.2 : 1;
      return Math.round(base * wave * (0.85 + next() * 0.3) * peak * 10) / 10;
    });
    return { id: label.toLowerCase().replaceAll(' ', '-'), label, values };
  });
  return { times, series };
}

export const routes = ['Skarholm', 'Norvik', 'Veldhaven', 'Ostrand', 'Lillesund', 'Tarnby'] as const;
