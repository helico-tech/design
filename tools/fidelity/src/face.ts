/** Finds the solid shape of a control in a picture: without its shadow, and to a part of a pixel. */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Face extends Rect {
  /** 0 on the ground and in a shadow, 1 on the face and on a line inside it. */
  coverage: (x: number, y: number) => number;
}

function middle(values: readonly number[]): number {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
}

/** Shadows are darker than the ground and faces are lighter, or have a colour. So one axis tells them apart. */
function coverageOf(lab: Float32Array, width: number, inkBox: Rect): Face['coverage'] {
  const [l0 = 0, a0 = 0, b0 = 0] = lab;
  const channels: [number[], number[], number[]] = [[], [], []];
  for (let y = inkBox.y + 5; y < inkBox.y + inkBox.h - 5; y++) {
    for (let x = inkBox.x + 5; x < inkBox.x + inkBox.w - 5; x++) {
      for (const c of [0, 1, 2] as const) channels[c].push(lab[(y * width + x) * 3 + c] ?? 0);
    }
  }
  const direction = [middle(channels[0]) - l0, middle(channels[1]) - a0, middle(channels[2]) - b0] as const;
  const length = direction[0] ** 2 + direction[1] ** 2 + direction[2] ** 2;
  return (x, y) => {
    const at = (y * width + x) * 3;
    const along =
      ((lab[at] ?? 0) - l0) * direction[0] +
      ((lab[at + 1] ?? 0) - a0) * direction[1] +
      ((lab[at + 2] ?? 0) - b0) * direction[2];
    return Math.min(1, Math.max(0, along / length));
  };
}

function inkRect(lab: Float32Array, width: number, height: number): Rect {
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 3;
      const far = Math.hypot(
        (lab[at] ?? 0) - (lab[0] ?? 0),
        (lab[at + 1] ?? 0) - (lab[1] ?? 0),
        (lab[at + 2] ?? 0) - (lab[2] ?? 0),
      );
      if (far <= 1.5) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/**
 * How much is missing up to the first pixel that is mostly face, going inwards. Not "completely": the glow of the blue
 * cap of a pop-up button tints the white pixels next to the edge.
 */
function gap(coverage: (step: number) => number, steps: number): number {
  let missing = 0;
  for (let step = 0; step < steps; step++) {
    const value = coverage(step);
    missing += 1 - value;
    if (value > 0.75) break;
  }
  return missing;
}

/** For loose text there is no face: `text` gives the box of the letters. */
export function measureFace(lab: Float32Array, width: number, height: number, text = false): Face {
  const box = inkRect(lab, width, height);
  if (box.w <= 0) throw new Error('The picture is empty.');
  if (text) return { ...box, coverage: () => 1 };
  const coverage = coverageOf(lab, width, box);
  const right = box.x + box.w - 1;
  const bottom = box.y + box.h - 1;
  const half = Math.floor(box.h / 2);
  // Not near the corners, where the shape turns away.
  const rows = Array.from({ length: Math.ceil(box.h / 5) }, (_, i) => box.y + Math.floor(box.h * 0.4) + i);
  const columns = Array.from({ length: Math.ceil(box.w / 2) }, (_, i) => box.x + Math.floor(box.w / 4) + i);
  const x0 = box.x + middle(rows.map((y) => gap((step) => coverage(box.x + step, y), half)));
  const x1 = right + 1 - middle(rows.map((y) => gap((step) => coverage(right - step, y), half)));
  const y0 = box.y + middle(columns.map((x) => gap((step) => coverage(x, box.y + step), half)));
  const y1 = bottom + 1 - middle(columns.map((x) => gap((step) => coverage(x, bottom - step), half)));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, coverage };
}

/** From the area that is missing at the four corners. A round corner of radius r leaves out (1 - π/4) r². */
export function cornerRadius(face: Face): number {
  const size = Math.floor(Math.min(face.w, face.h) / 2);
  const left = Math.round(face.x);
  const right = Math.round(face.x + face.w) - 1;
  const top = Math.round(face.y);
  const bottom = Math.round(face.y + face.h) - 1;
  let missing = 0;
  for (let row = 0; row < size; row++) {
    for (const y of [top + row, bottom - row]) {
      missing +=
        gap((step) => face.coverage(left + step, y), size) + gap((step) => face.coverage(right - step, y), size);
    }
  }
  return Math.sqrt(missing / 4 / (1 - Math.PI / 4));
}

/** One part of a picture. For a control with more than its face in it: a box with words, a knob on a line. */
export function part(
  lab: Float32Array,
  width: number,
  height: number,
  { x, y, w, h }: Rect,
): [Float32Array, number, number] {
  if (x < 0 || y < 0 || x + w > width || y + h > height) throw new Error('The face lies outside the picture.');
  const result = new Float32Array(w * h * 3);
  for (let row = 0; row < h; row++) {
    const start = ((y + row) * width + x) * 3;
    result.set(lab.subarray(start, start + w * 3), row * w * 3);
  }
  return [result, w, h];
}
