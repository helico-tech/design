import { type CurveFactory, curveLinear, curveMonotoneX, curveStep, line } from 'd3-shape';

export type ChartCurve = 'linear' | 'monotone' | 'step';
export type PlotPoint = readonly [x: number, y: number];

const curves: Readonly<Record<ChartCurve, CurveFactory>> = {
  linear: curveLinear,
  monotone: curveMonotoneX,
  step: curveStep,
};

/** Straight pieces in one bend. More of them nobody can see. */
const pieces = 8;

/**
 * A curve as many points. A line and the ground below it are made of the same points, so they never come apart, and a design
 * gets the ground as a box that is cut out: CSS cuts along a path only in pixels, and then it would not stretch.
 *
 * `monotone` never goes above or below the values, so it does not invent a peak.
 */
export function curvePoints(points: readonly PlotPoint[], curve: ChartCurve): readonly PlotPoint[] {
  if (curve === 'linear' || points.length < 3) return points;
  const all: PlotPoint[] = [];
  const add = (x: number, y: number): void => void all.push([x, y]);
  const pen = {
    moveTo: add,
    lineTo: add,
    closePath: () => undefined,
    bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) {
      const [x0, y0] = all.at(-1)!;
      for (let piece = 1; piece <= pieces; piece += 1) {
        const t = piece / pieces;
        const [a, b, c, d] = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3];
        add(a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3);
      }
    },
  };
  line<PlotPoint>()
    .curve(curves[curve])
    // d3 only calls the four functions above.
    .context(pen as unknown as CanvasRenderingContext2D)([...points]);
  return all;
}

/** What is before and after a place. The place itself is in both, or a line in two parts would have a hole there. */
export function splitAt(
  points: readonly PlotPoint[],
  x: number,
): [before: readonly PlotPoint[], after: readonly PlotPoint[]] {
  const goesLeft = points.length > 1 && points.at(-1)![0] < points[0]![0];
  const index = points.findIndex(([at]) => (goesLeft ? at <= x : at >= x));
  if (index === -1) return [points, []];
  if (index === 0) return [points.slice(0, 1), points];
  const [[x0, y0], [x1, y1]] = [points[index - 1]!, points[index]!];
  const edge: PlotPoint = [x, x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)];
  return [
    [...points.slice(0, index), edge],
    [edge, ...points.slice(x1 === x ? index + 1 : index)],
  ];
}

/** For `d` of a path. */
export const linePath = (points: readonly PlotPoint[]): string =>
  points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
