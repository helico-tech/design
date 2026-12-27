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
  const step = type === 'bar' ? width / Math.max(1, count) : width / Math.max(1, count - 1);
  const x = (index: number): number => (type === 'bar' ? (index + 0.5) * step : count === 1 ? width / 2 : index * step);
  // All the same is a line in the middle, and not at the bottom.
  const y = (value: number): number =>
    max > min ? height - ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * height : height / 2;
  const at = (index: number): string => `${x(index).toFixed(2)} ${y(points[index]!).toFixed(2)}`;
  const indices = Array.from({ length: count }, (_, index) => index);
  const pieces = piecesOf(pickPoints(indices, points, { from: 0, to: Math.max(1, count - 1), columns: width }));
  const lines = pieces.filter((piece) => piece.length > 1);
  const last = pieces.at(-1)?.at(-1);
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
        {type === 'bar'
          ? indices.map((index) => {
              const value = points[index];
              if (value === null || value === undefined || !Number.isFinite(value)) return null;
              const [top, bottom] = [Math.min(y(value), y(0)), Math.max(y(value), y(0))];
              return (
                <rect
                  key={index}
                  x={x(index) - step * 0.4}
                  y={top}
                  width={step * 0.8}
                  height={bottom - top}
                  data-slot="sparkline-bar"
                  data-incomplete={incomplete && index === count - 1 ? '' : undefined}
                />
              );
            })
          : null}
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
