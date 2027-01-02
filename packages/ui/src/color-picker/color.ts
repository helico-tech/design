export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';
export type Rgb = readonly [r: number, g: number, b: number, alpha: number];
export type Hsv = readonly [hue: number, saturation: number, brightness: number, alpha: number];
type Lch = readonly [lightness: number, chroma: number, hue: number, alpha: number];

export const clamp = (n: number): number => Math.min(1, Math.max(0, n));
const turn = (degrees: number): number => ((degrees % 360) + 360) % 360;
const rounded = (n: number, places = 3): string => String(Number(n.toFixed(places)));
const byte = (n: number): number => Math.round(clamp(n) * 255);
const hexadecimal = (n: number): string => byte(n).toString(16).padStart(2, '0');
const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i;

function numberPart(text: string, scale: number): number {
  if (text === 'none') return 0;
  return number.test(text) ? (text.endsWith('%') ? Number(text.slice(0, -1)) / 100 : Number(text) / scale) : NaN;
}

function huePart(text: string): number {
  if (text === 'none') return 0;
  const match = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(deg|grad|rad|turn)?$/i.exec(text);
  if (!match) return NaN;
  const n = Number(match[1]);
  return turn(
    match[2] === 'turn' ? n * 360 : match[2] === 'rad' ? (n * 180) / Math.PI : match[2] === 'grad' ? n * 0.9 : n,
  );
}

const linear = (n: number): number => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
const gamma = (n: number): number => clamp(n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055);

function fromLch([l, c, h, alpha]: Lch): Rgb {
  const angle = (h * Math.PI) / 180;
  const a = c * Math.cos(angle);
  const b = c * Math.sin(angle);
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    gamma(4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z),
    gamma(-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z),
    gamma(-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z),
    alpha,
  ];
}

function toLch([r, g, b, alpha]: Rgb): Lch {
  const red = linear(r);
  const green = linear(g);
  const blue = linear(b);
  const x = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const y = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const z = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  const l = 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z;
  const a = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
  const c = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
  const chroma = Math.hypot(a, c);
  return [clamp(l), chroma, chroma < 0.00001 ? 0 : turn((Math.atan2(c, a) * 180) / Math.PI), alpha];
}

export function toHsv([r, g, b, alpha]: Rgb): Hsv {
  const high = Math.max(r, g, b);
  const difference = high - Math.min(r, g, b);
  const delta = difference < 0.00001 ? 0 : difference;
  const h = delta === 0 ? 0 : r === high ? (g - b) / delta : g === high ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [turn(h * 60), high === 0 ? 0 : delta / high, high, alpha];
}

export function fromHsv([h, s, v, alpha]: Hsv): Rgb {
  const channel = (offset: number): number => {
    const k = (offset + turn(h) / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [channel(5), channel(3), channel(1), alpha];
}

function fromHsl(h: number, s: number, l: number, alpha: number): Rgb {
  const v = l + s * Math.min(l, 1 - l);
  return fromHsv([h, v === 0 ? 0 : 2 * (1 - l / v), v, alpha]);
}

/** Absolute CSS colours in the four picker formats; no browser or document needed. */
export function parseColor(input: string): { rgb: Rgb; lch?: Lch } | null {
  const text = input.trim().toLowerCase();
  const hex = /^#?([\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/.exec(text)?.[1];
  if (hex) {
    const full = hex.length < 5 ? Array.from(hex, (digit) => digit + digit).join('') : hex;
    const channel = (index: number): number => Number.parseInt(full.slice(index, index + 2), 16) / 255;
    return { rgb: [channel(0), channel(2), channel(4), full.length === 8 ? channel(6) : 1] };
  }
  const match = /^(rgba?|hsla?|oklch)\(([^()]*)\)$/.exec(text);
  if (!match) return null;
  const [, kind, body = ''] = match;
  const comma = body.includes(',');
  if (comma && (kind === 'oklch' || body.includes('/'))) return null;
  const [values = '', slash, ...rest] = body.split('/');
  const parts = comma ? values.split(',').map((part) => part.trim()) : values.trim().split(/\s+/);
  const [x = '', y = '', z = '', fourth] = parts;
  if (rest.length || parts.length < 3 || parts.length > (comma ? 4 : 3)) return null;
  const opacity = slash?.trim() ?? fourth;
  const alpha = opacity === undefined ? 1 : numberPart(opacity, 1);
  if (!Number.isFinite(alpha)) return null;
  if (kind?.startsWith('rgb')) {
    const [r, g, b] = [x, y, z].map((part) => numberPart(part, 255));
    return Number.isFinite(r! + g! + b!) ? { rgb: [clamp(r!), clamp(g!), clamp(b!), clamp(alpha)] } : null;
  }
  if (kind?.startsWith('hsl')) {
    if (comma && (!y.endsWith('%') || !z.endsWith('%'))) return null;
    const h = huePart(x);
    const s = numberPart(y, 100);
    const l = numberPart(z, 100);
    return Number.isFinite(h + s + l) ? { rgb: fromHsl(h, clamp(s), clamp(l), clamp(alpha)) } : null;
  }
  const l = numberPart(x, 1);
  const c = numberPart(y, 1) * (y.endsWith('%') ? 0.4 : 1);
  const h = huePart(z);
  if (!Number.isFinite(l + c + h)) return null;
  const lch: Lch = [clamp(l), Math.min(2, Math.max(0, c)), h, clamp(alpha)];
  return { rgb: fromLch(lch), lch };
}

export function colorText(rgb: Rgb, format: ColorFormat, alpha: boolean, sourceLch?: Lch): string {
  const [r, g, b, a] = rgb;
  const hasAlpha = alpha && a < 1;
  const opacity = hasAlpha ? ' / ' + rounded(a) : '';
  if (format === 'hex')
    return '#' + hexadecimal(r) + hexadecimal(g) + hexadecimal(b) + (hasAlpha ? hexadecimal(a) : '');
  const functional = (components: string): string => `${format}(${components}${opacity})`;
  if (format === 'rgb') return functional(`${rounded(r * 255)} ${rounded(g * 255)} ${rounded(b * 255)}`);
  if (format === 'oklch') {
    const [l, c, h] = sourceLch ?? toLch(rgb);
    return functional(`${rounded(l * 100)}% ${rounded(c, 5)} ${rounded(h)}`);
  }
  const [h, s, v] = toHsv(rgb);
  const light = v * (1 - s / 2);
  const saturation = light === 0 || light === 1 ? 0 : (v - light) / Math.min(light, 1 - light);
  return functional(`${rounded(h)} ${rounded(saturation * 100)}% ${rounded(light * 100)}%`);
}

export const black: Rgb = [0, 0, 0, 1];
export const formattedColor = (value: string, format: ColorFormat, alpha: boolean): string => {
  const parsed = parseColor(value);
  return colorText(parsed?.rgb ?? black, format, alpha, parsed?.lch);
};
