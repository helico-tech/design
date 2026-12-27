import type * as React from 'react';
import { extentOf, pickPoints, piecesOf } from '../core/chart/reduce';
import type { SeriesColor } from '../core/chart/series';
import type { sparklineSpec } from './sparkline.spec';

export interface SparklineProps extends Omit<React.ComponentProps<'span'>, 'children' | 'color'> {
  /** From old to new. `null` is a gap, and never zero. */
  points: ArrayLike<number | null>;
  /** What it says, not what it is: "Rising, from 12 to 48 in seven days". `null` when the words beside it say the same. */
  label: string | null;
  type?: (typeof sparklineSpec.axes.type)[number];
  /** Leave it out for the colour of the text around it. */
  color?: SeriesColor;
  /** The ends of the scale. Give rows that people compare the same ones. */
  min?: number;
  max?: number;
  /** The last value still changes, as today does. */
  incomplete?: boolean;
}

/** Its own units: 100 wide and 20 high. A design gives it a size, and the lines keep their width. */
const width = 100;
const height = 20;

/** More of them are thinner than a pixel. Then some values share a bar, and the largest of them stands for all. */
const mostBars = 50;

/** Which value each bar shows, as an index. `null` where none of them is a number. */
function barsOf(points: ArrayLike<number | null>): (number | null)[] {
  const bars = Array.from({ length: Math.min(mostBars, points.length) }, (): number | null => null);
  for (let index = 0; index < points.length; index += 1) {
    const value = points[index];
    if (value === null || value === undefined || !Number.isFinite(value)) continue;
    const bar = Math.floor((index * bars.length) / points.length);
    const known = bars[bar];
    if (known === null || known === undefined || Math.abs(value) > Math.abs(points[known]!)) bars[bar] = index;
  }
  return bars;
}

/** A small trend in a line of text, a cell or a tile. No axes and no values: for those use `TimeSeriesChart`. */
export function Sparkline({
  points,
  label,
  type = 'line',
  color,
  min: ownMin,
  max: ownMax,
  incomplete = false,
  ...props
}: SparklineProps): React.ReactElement {
  const count = points.length;
  const hasZero = type !== 'line';
  const [low, high] = extentOf(points, hasZero ? [0] : []) ?? [0, 1];
  const [min, max] = [ownMin ?? low, ownMax ?? high];
  const x = (index: number): number => (count === 1 ? width / 2 : (index * width) / (count - 1));
  // All the same is a line in the middle, and not at the bottom. Only what has a zero stands on it.
  const flat = hasZero ? height : height / 2;
  const y = (value: number): number =>
    max > min ? height - ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * height : flat;
  const bars = type === 'bar' ? barsOf(points) : [];
  const step = width / Math.max(1, bars.length);
  const at = (index: number): string => `${x(index).toFixed(2)} ${y(points[index]!).toFixed(2)}`;
  const indices = Array.from({ length: count }, (_, index) => index);
  const pieces = piecesOf(pickPoints(indices, points, { from: 0, to: Math.max(1, count - 1), columns: width }));
  const lines = pieces.filter((piece) => piece.length > 1);
  const last = pieces.at(-1)?.at(-1);
  // A value between two gaps. The last one has a dot already.
  const lone = pieces.flatMap((piece) => (piece.length === 1 && piece[0] !== last ? piece : []));
  const zero = y(0).toFixed(2);
  const path = (piece: readonly number[]): string =>
    piece.map((index, order) => `${order === 0 ? 'M' : 'L'}${at(index)}`).join('');
  return (
    <span
      {...(label === null ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
      {...props}
      data-slot="sparkline"
      data-type={type}
      data-color={color}
    >
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {bars.map((index, place) => {
          if (index === null) return null;
          const [end, start] = [y(points[index]!), y(0)];
          return (
            <rect
              key={index}
              x={(place + 0.1) * step}
              y={Math.min(start, end)}
              width={step * 0.8}
              height={Math.abs(start - end)}
              data-slot="sparkline-bar"
              data-incomplete={incomplete && place === bars.length - 1 ? '' : undefined}
            />
          );
        })}
        {type === 'area'
          ? lines.map((piece) => (
              <path
                key={piece[0]}
                d={`${path(piece)}L${x(piece.at(-1)!).toFixed(2)} ${zero}L${x(piece[0]!).toFixed(2)} ${zero}Z`}
                data-slot="sparkline-area"
              />
            ))
          : null}
        {type === 'bar'
          ? null
          : lines.map((piece) => {
              const isOpen = incomplete && piece.at(-1) === count - 1;
              const sure = isOpen ? piece.slice(0, -1) : piece;
              return [
                sure.length > 1 ? (
                  <path key={piece[0]} d={path(sure)} vectorEffect="non-scaling-stroke" data-slot="sparkline-line" />
                ) : null,
                isOpen ? (
                  <path
                    key="incomplete"
                    d={path(piece.slice(-2))}
                    vectorEffect="non-scaling-stroke"
                    data-slot="sparkline-line"
                    data-incomplete=""
                  />
                ) : null,
              ];
            })}
        {/* A line of no length with round ends: a dot that stays round, however the picture is stretched. */}
        {type === 'bar'
          ? null
          : lone.map((index) => (
              <path
                key={index}
                d={`M${at(index)}h0`}
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                data-slot="sparkline-line"
              />
            ))}
        {type === 'bar' || last === undefined ? null : (
          <path
            d={`M${at(last)}h0`}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            data-slot="sparkline-end"
          />
        )}
      </svg>
    </span>
  );
}
