import { deltaE, toLab } from './color.ts';
import { cornerRadius, type Face, measureFace, part, type Rect } from './face.ts';

/** RGBA, 2 device pixels per CSS pixel. All distances in this file are device pixels. */
export interface Image {
  data: Uint8Array;
  width: number;
  height: number;
}

export const axes = ['box', 'radius', 'fill', 'detail', 'edge'] as const;
export type Axis = (typeof axes)[number];
export type Errors = Record<Axis, number>;

export interface Score {
  /** 100 is the same picture. The worst axis weighs most, so a good text cannot hide a wrong corner. */
  score: number;
  worst: Axis;
  errors: Errors;
  /** What was measured, to read next to the numbers: width, height and radius in CSS px. */
  native: string;
  ours: string;
}

/**
 * Per axis: the error that WebKit shows on a match that is as good as it gets, and the error that a careful person
 * sees. From the study in docs/research/hillclimb.md, section 5. Do not tune them to raise a score.
 */
const tolerance: Record<Axis, { floor: number; step: number }> = {
  box: { floor: 0.25, step: 2 },
  radius: { floor: 0.5, step: 3 },
  fill: { floor: 0.35, step: 2.5 },
  detail: { floor: 0.1, step: 3 },
  edge: { floor: 0.01, step: 0.25 },
};

/** Pixels that differ from the empty ground, which is the colour of the first pixel. */
function ink(lab: Float32Array): Uint8Array {
  const [l = 0, a = 0, b = 0] = lab;
  return Uint8Array.from({ length: lab.length / 3 }, (_, i) =>
    Math.hypot((lab[i * 3] ?? 0) - l, (lab[i * 3 + 1] ?? 0) - a, (lab[i * 3 + 2] ?? 0) - b) > 1.5 ? 1 : 0,
  );
}

function blurred(lab: Float32Array, width: number, height: number, sigma: number): Float32Array {
  const reach = Math.ceil(3 * sigma);
  const kernel = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma ** 2)));
  const total = kernel.reduce((sum, value) => sum + value, 0);
  const pass = (source: Float32Array, dx: number, dy: number): Float32Array => {
    const result = new Float32Array(source.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        for (let k = -reach; k <= reach; k++) {
          const fromX = Math.min(width - 1, Math.max(0, x + k * dx));
          const fromY = Math.min(height - 1, Math.max(0, y + k * dy));
          const weight = (kernel[k + reach] ?? 0) / total;
          for (let c = 0; c < 3; c++) {
            const at = (y * width + x) * 3 + c;
            result[at] = (result[at] ?? 0) + weight * (source[(fromY * width + fromX) * 3 + c] ?? 0);
          }
        }
      }
    }
    return result;
  };
  return pass(pass(lab, 1, 0), 0, 1);
}

/** Pixels where the lightness changes quickly (Sobel). */
function outlines(lab: Float32Array, width: number, height: number, counted: Uint8Array): Uint8Array {
  const result = new Uint8Array(width * height);
  const l = (x: number, y: number): number => lab[(y * width + x) * 3] ?? 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const across =
        l(x + 1, y - 1) + 2 * l(x + 1, y) + l(x + 1, y + 1) - l(x - 1, y - 1) - 2 * l(x - 1, y) - l(x - 1, y + 1);
      const down =
        l(x - 1, y + 1) + 2 * l(x, y + 1) + l(x + 1, y + 1) - l(x - 1, y - 1) - 2 * l(x, y - 1) - l(x + 1, y - 1);
      if (Math.hypot(across, down) > 8 && counted[y * width + x]) result[y * width + x] = 1;
    }
  }
  return result;
}

/** For each pixel, how far away the nearest marked one is. */
function distances(marked: Uint8Array, width: number, height: number): Float32Array {
  const result = Float32Array.from(marked, (value) => (value ? 0 : 1e6));
  const relax = (x: number, y: number, side: -1 | 1): void => {
    const at = y * width + x;
    let best = result[at] ?? 1e6;
    const look = (dx: number, dy: number, cost: number): void => {
      if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) return;
      best = Math.min(best, (result[at + dy * width + dx] ?? 1e6) + cost);
    };
    look(side, 0, 1);
    look(0, side, 1);
    look(-1, side, Math.SQRT2);
    look(1, side, Math.SQRT2);
    result[at] = best;
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) relax(x, y, -1);
  for (let y = height - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) relax(x, y, 1);
  return result;
}

/** How far the outlines of one picture are from those of the other, on average and in both directions. */
function outlineDistance(one: Uint8Array, two: Uint8Array, width: number, height: number): number {
  const mean = (from: Uint8Array, to: Uint8Array): number => {
    const far = distances(to, width, height);
    let sum = 0;
    let count = 0;
    for (const [i, value] of from.entries()) {
      if (!value) continue;
      sum += Math.min(8, far[i] ?? 8);
      count++;
    }
    return count === 0 ? 0 : sum / count;
  };
  return (mean(one, two) + mean(two, one)) / 2;
}

/** The captures have two device pixels per CSS pixel. */
const css = (value: number): string => (value / 2).toFixed(1);

function describe(face: Face, radius: number): string {
  return `${css(face.w)}x${css(face.h)} r${css(radius)}`;
}

export function combine(errors: Errors): { score: number; worst: Axis } {
  let worst: Axis = 'box';
  let most = -1;
  let sum = 0;
  for (const axis of axes) {
    const { floor, step } = tolerance[axis];
    const amount = Math.max(0, errors[axis] - floor) / step;
    if (amount > most) [worst, most] = [axis, amount];
    sum += amount ** 3;
  }
  return { score: 100 * Math.exp(-0.7 * Math.cbrt(sum)), worst };
}

export interface CompareOptions {
  /** Left out of `fill`, `detail` and `edge`: a drawing of our own. */
  masks?: readonly Rect[];
  /** Loose text: the box is the box of its letters, and also its place counts. */
  text?: boolean;
  /** Where the face is, when there is more in the picture. `box` and `radius` look only there, in both pictures. */
  face?: Rect;
}

/** Compares two pictures of the same size, without moving one of them. */
export function compare(native: Image, ours: Image, { masks = [], text = false, face }: CompareOptions = {}): Score {
  const { width, height } = native;
  if (width !== ours.width || height !== ours.height) {
    throw new Error(`The pictures are ${width}x${height} and ${ours.width}x${ours.height}.`);
  }
  const labs = [toLab(native.data), toLab(ours.data)] as const;
  const inks = [ink(labs[0]), ink(labs[1])] as const;
  const counted = new Uint8Array(width * height).fill(1);
  for (const { x, y, w, h } of masks) {
    for (let row = Math.max(0, Math.floor(y)); row < Math.min(height, y + h); row++) {
      counted.fill(0, row * width + Math.max(0, Math.floor(x)), row * width + Math.min(width, Math.ceil(x + w)));
    }
  }
  const pixels: number[] = [];
  for (let i = 0; i < width * height; i++) if (counted[i] && (inks[0][i] || inks[1][i])) pixels.push(i);
  if (pixels.length === 0) throw new Error('Both pictures are empty.');

  const soft = [blurred(labs[0], width, height, 1.5), blurred(labs[1], width, height, 1.5)] as const;
  const fills = pixels.map((i) => deltaE(soft[0], soft[1], i)).toSorted((a, b) => a - b);
  const detail = pixels.reduce((sum, i) => sum + deltaE(labs[0], labs[1], i), 0) / pixels.length;
  const edge = outlineDistance(
    outlines(labs[0], width, height, counted),
    outlines(labs[1], width, height, counted),
    width,
    height,
  );

  const measure = (lab: Float32Array): Face =>
    face ? measureFace(...part(lab, width, height, face)) : measureFace(lab, width, height, text);
  const faces = [measure(labs[0]), measure(labs[1])] as const;
  const radii = [0, 0];
  if (!text) for (const side of [0, 1] as const) radii[side] = cornerRadius(faces[side]);
  let box = Math.abs(faces[0].w - faces[1].w) + Math.abs(faces[0].h - faces[1].h);
  if (text) box += Math.abs(faces[0].x - faces[1].x) + Math.abs(faces[0].y - faces[1].y);

  const errors: Errors = {
    box,
    radius: Math.abs((radii[0] ?? 0) - (radii[1] ?? 0)),
    fill: fills[Math.floor(fills.length / 2)] ?? 0,
    detail,
    edge,
  };
  return {
    ...combine(errors),
    errors,
    native: describe(faces[0], radii[0] ?? 0),
    ours: describe(faces[1], radii[1] ?? 0),
  };
}
