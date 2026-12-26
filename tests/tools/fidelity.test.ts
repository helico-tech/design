import { compare, type Errors, type Image } from '@helico-tech/fidelity/score';
import { ratchet } from '@helico-tech/fidelity/ratchet';
import { describe, expect, test } from 'vitest';

interface Drawing {
  x?: number;
  width?: number;
  radius?: number;
  face?: number;
  /** A dark bar, in place of words. */
  bar?: number;
}

/** A button at twice its size on a grey ground, with soft edges as a renderer draws them. */
function draw({ x = 20, width = 120, radius = 10, face = 255, bar = 30 }: Drawing = {}): Image {
  const size = { width: 160, height: 80 };
  const [top, height] = [20, 40];
  const data = new Uint8Array(size.width * size.height * 4).fill(255);
  for (let row = 0; row < size.height; row++) {
    for (let column = 0; column < size.width; column++) {
      const dx = Math.max(x + radius - column - 0.5, column + 0.5 - (x + width - radius), 0);
      const dy = Math.max(top + radius - row - 0.5, row + 0.5 - (top + height - radius), 0);
      const inside = Math.min(1, Math.max(0, radius - Math.hypot(dx, dy) + 0.5));
      const isBar = row >= 36 && row < 44 && column >= x + bar && column < x + bar + 40;
      const value = isBar ? 38 : 236 + (face - 236) * inside;
      data.fill(value, (row * size.width + column) * 4, (row * size.width + column) * 4 + 3);
    }
  }
  return { data, ...size };
}

describe('the fidelity score', () => {
  test('is 100 for the same picture', () => {
    expect(compare(draw(), draw()).score).toBe(100);
  });

  test.each([
    ['a wider box', { width: 124 }, 'box'],
    ['another radius', { radius: 4 }, 'radius'],
    ['words at another place', { bar: 34 }, 'detail'],
  ] as const)('sees %s', (_, change, axis) => {
    const { score, errors } = compare(draw(), draw(change));
    expect(score).toBeLessThan(90);
    expect(errors[axis]).toBeGreaterThan(0.5);
  });

  test('sees another colour of the face', () => {
    const { score, errors } = compare(draw(), draw({ face: 245 }));
    expect(score).toBeLessThan(80);
    expect(errors.fill).toBeGreaterThan(1);
    expect(errors.box).toBeLessThan(0.25);
  });

  test('measures the box in device pixels and shows it in points', () => {
    const { native, errors } = compare(draw(), draw({ width: 124 }));
    expect(native).toContain('60.0x20.0');
    expect(errors.box).toBeCloseTo(4, 1);
  });

  test('leaves a masked part out', () => {
    const masks = [{ x: 48, y: 34, w: 50, h: 12 }];
    expect(compare(draw(), draw({ bar: 34 }), { masks }).score).toBe(100);
  });

  test('measures only the face that it is told, and not the words beside it', () => {
    // A small box with a bar beside it, as a checkbox with its label.
    const box = { x: 30, width: 40, bar: 60 };
    const face = { x: 20, y: 10, w: 60, h: 60 };
    const { native, errors } = compare(draw(box), draw({ ...box, width: 44 }), { face });
    expect(native).toContain('20.0x20.0');
    expect(errors.box).toBeCloseTo(4, 1);
    expect(compare(draw(box), draw({ ...box, bar: 70 }), { face }).errors.box).toBe(0);
    expect(() => compare(draw(), draw(), { face: { ...face, w: 200 } })).toThrow('outside the picture');
  });

  test('refuses pictures of different sizes', () => {
    const small = { data: new Uint8Array(4 * 4 * 4), width: 4, height: 4 };
    expect(() => compare(draw(), small)).toThrow('160x80 and 4x4');
  });
});

describe('the fidelity ratchet', () => {
  const errors: Errors = { box: 0, radius: 0, fill: 0, detail: 0, edge: 0 };
  const entry = (score: number, more: Partial<Errors> = {}, ref = 'one') => ({
    ref,
    score,
    errors: { ...errors, ...more },
  });

  test('lets an equal or slightly different score pass', () => {
    expect(ratchet({ a: entry(80) }, { a: entry(79.9) })).toMatchObject({ drops: [], gains: [] });
  });

  test('keeps the better score', () => {
    const { drops, gains, next } = ratchet({ a: entry(80), b: entry(80) }, { a: entry(90), b: entry(79.9) });
    expect({ drops, gains, a: next['a']?.score, b: next['b']?.score }).toEqual({
      drops: [],
      gains: ['a'],
      a: 90,
      b: 80,
    });
  });

  test('fails on a lower score', () => {
    expect(ratchet({ a: entry(80) }, { a: entry(70) }).drops).toEqual(['a: 80 -> 70']);
  });

  test('fails on one worse axis behind a better total', () => {
    expect(ratchet({ a: entry(80) }, { a: entry(85, { fill: 0.5 }) }).drops).toEqual([
      'a: the error in fill went from 0 to 0.5',
    ]);
  });

  test('fails when a case disappears, but not in a run of some cases', () => {
    expect(ratchet({ a: entry(80) }, {}).drops).toHaveLength(1);
    expect(ratchet({ a: entry(80) }, {}, { partial: true }).drops).toEqual([]);
  });

  test('starts again when the native picture is another one', () => {
    const { drops, changed, next } = ratchet({ a: entry(80) }, { a: entry(60, {}, 'two') });
    expect({ drops, changed, score: next['a']?.score }).toEqual({ drops: [], changed: ['a'], score: 60 });
  });
});
