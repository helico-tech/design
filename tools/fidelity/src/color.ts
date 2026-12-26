/** CIELAB (D65) and the CIEDE2000 difference: numbers that grow with what an eye sees. */

const linear = Float64Array.from({ length: 256 }, (_, index) => {
  const c = index / 255;
  return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

function curve(t: number): number {
  return t > 216 / 24_389 ? Math.cbrt(t) : ((24_389 / 27) * t + 16) / 116;
}

/** Three numbers per pixel, from RGBA bytes. */
export function toLab(rgba: Uint8Array): Float32Array {
  const lab = new Float32Array((rgba.length / 4) * 3);
  for (let i = 0, o = 0; i < rgba.length; i += 4, o += 3) {
    const r = linear[rgba[i] ?? 0] ?? 0;
    const g = linear[rgba[i + 1] ?? 0] ?? 0;
    const b = linear[rgba[i + 2] ?? 0] ?? 0;
    const x = curve((0.412_390_8 * r + 0.357_584_3 * g + 0.180_480_8 * b) / 0.950_47);
    const y = curve(0.212_639 * r + 0.715_168_7 * g + 0.072_192_3 * b);
    const z = curve((0.019_330_8 * r + 0.119_194_8 * g + 0.950_532_2 * b) / 1.088_83);
    lab[o] = 116 * y - 16;
    lab[o + 1] = 500 * (x - y);
    lab[o + 2] = 200 * (y - z);
  }
  return lab;
}

const rad = Math.PI / 180;
const pow25 = 25 ** 7;

function hue(a: number, b: number): number {
  if (a === 0 && b === 0) return 0;
  const angle = Math.atan2(b, a) / rad;
  return angle < 0 ? angle + 360 : angle;
}

/** CIEDE2000 between pixel `i` of two Lab images. 1 is about the smallest difference that people see. */
export function deltaE(one: Float32Array, two: Float32Array, i: number): number {
  const [L1 = 0, a1 = 0, b1 = 0] = one.subarray(i * 3, i * 3 + 3);
  const [L2 = 0, a2 = 0, b2 = 0] = two.subarray(i * 3, i * 3 + 3);
  if (L1 === L2 && a1 === a2 && b1 === b2) return 0;
  const cMean = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7;
  const g = 1 + 0.5 * (1 - Math.sqrt(cMean / (cMean + pow25)));
  const c1 = Math.hypot(a1 * g, b1);
  const c2 = Math.hypot(a2 * g, b2);
  const h1 = hue(a1 * g, b1);
  const h2 = hue(a2 * g, b2);
  const colourful = c1 * c2 !== 0;

  let dh = colourful ? h2 - h1 : 0;
  if (dh > 180) dh -= 360;
  else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * rad);
  let h = h1 + h2;
  if (colourful) {
    if (Math.abs(h1 - h2) <= 180) h /= 2;
    else h = h < 360 ? (h + 360) / 2 : (h - 360) / 2;
  }

  const l = (L1 + L2) / 2;
  const c = (c1 + c2) / 2;
  const t =
    1 -
    0.17 * Math.cos((h - 30) * rad) +
    0.24 * Math.cos(2 * h * rad) +
    0.32 * Math.cos((3 * h + 6) * rad) -
    0.2 * Math.cos((4 * h - 63) * rad);
  const rotation = -2 * Math.sqrt(c ** 7 / (c ** 7 + pow25)) * Math.sin(60 * Math.exp(-(((h - 275) / 25) ** 2)) * rad);
  const partL = (L2 - L1) / (1 + (0.015 * (l - 50) ** 2) / Math.sqrt(20 + (l - 50) ** 2));
  const partC = (c2 - c1) / (1 + 0.045 * c);
  const partH = dH / (1 + 0.015 * c * t);
  return Math.sqrt(partL ** 2 + partC ** 2 + partH ** 2 + rotation * partC * partH);
}
