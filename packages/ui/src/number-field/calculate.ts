/** How a language and a format write numbers, as far as it matters in a sum. */
interface Writing {
  digits: ReadonlyMap<string, string>;
  groups: readonly string[];
  decimals: readonly string[];
  /** Currency and unit, in each form that depends on the number. The longest first, or `g` would cut into `grams`. */
  labels: readonly string[];
  inPercent: boolean;
}

const samples = [1_234_567.8, 0, 1, 2, 3, 5, 6, 11, 21, 100, 1.01, 1.5];
const percentSign = /[%٪％﹪]/;

function writingOf(locale: Intl.LocalesArgument, format: Intl.NumberFormatOptions): Writing {
  const { numberingSystem } = format;
  const groups = new Set<string>();
  const decimals = new Set<string>();
  const labels = new Set<string>();
  // Money can have other signs than a plain number, and people type both. The own signs of the format go first.
  for (const options of [format, { numberingSystem }]) {
    const writer = new Intl.NumberFormat(locale, options);
    for (const { type, value } of samples.flatMap((sample) => writer.formatToParts(sample))) {
      if (type === 'decimal' && !groups.has(value)) decimals.add(value);
      if (type === 'group' && !decimals.has(value)) groups.add(value);
      if (type === 'currency' || type === 'unit' || (type === 'literal' && /\p{L}/u.test(value)))
        labels.add(value.replaceAll(/\p{Cf}/gu, ''));
    }
  }
  const digits = Array.from(
    new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false }).format(9_876_543_210),
  );
  return {
    digits: new Map(digits.map((digit, index) => [digit, String(9 - index)])),
    groups: [...groups],
    decimals: [...decimals],
    labels: [...labels]
      .filter((label) => !decimals.has(label) && !percentSign.test(label))
      .toSorted((a, b) => b.length - a.length),
    inPercent: format.style === 'percent' || format.unit === 'percent',
  };
}

/** The sum in `0-9 . + - * / ( ) %`. A sign that nobody can read here stays in it. */
function toPlain(text: string, { digits, groups, decimals, labels }: Writing, isAccounting: boolean): string {
  let plain = text.replaceAll(/\p{Cf}/gu, '');
  for (const label of labels) plain = plain.replaceAll(label, '');
  plain = plain.replaceAll(/[٠-٩۰-۹０-９]/g, (digit) => String(digit.codePointAt(0)! % 16));
  plain = Array.from(plain, (sign) => digits.get(sign) ?? sign).join('');
  for (const group of groups) plain = plain.replaceAll(/['’]/.test(group) ? /['’]/g : group, '');
  for (const decimal of decimals) plain = plain.replaceAll(decimal, '.');
  plain = plain
    .replaceAll(/[\s，٬]/g, '')
    .replaceAll(/[．٫]/g, '.')
    .replaceAll(/[−－‒–—﹣]/g, '-')
    .replaceAll(/[＋﹢]/g, '+')
    .replaceAll(/[×✕＊xX]/g, '*')
    .replaceAll(/[÷∕⁄／:：]/g, '/')
    .replaceAll('（', '(')
    .replaceAll('）', ')')
    .replaceAll(new RegExp(percentSign, 'g'), '%');
  // In a bookkeeping format `(5)` is minus five.
  return isAccounting ? plain.replaceAll(/\((\d[\d.]*)\)/g, '-$1') : plain;
}

const plainOf = (text: string, writing: Writing, format: Intl.NumberFormatOptions): string =>
  toPlain(text, writing, format.currencySign === 'accounting');

/** `100/3`: an operator after a number or a bracket. A minus in front only makes a number negative. */
export function isSum(text: string, locale?: Intl.LocalesArgument, format: Intl.NumberFormatOptions = {}): boolean {
  const writing = writingOf(locale, format);
  const plain = plainOf(text, writing, format);
  return /[\d.)%][-+]|[(*/^]/.test(plain) || (plain.includes('%') && !writing.inPercent);
}

/** A number in a sum. `50%` counts as 50 here, so that `50% / 2` is 25%. */
interface Amount {
  number: number;
  isPercent: boolean;
}

const nothing: Amount = { number: Number.NaN, isPercent: false };
const priority: Readonly<Record<string, number>> = { '+': 1, '-': 1, '*': 2, '/': 2 };

/** Digits after the point, also of `1e-7`. */
function placesOf(number: number): number {
  const [, fraction = '', power = '0'] = /(?:\.(\d+))?(?:e([-+]\d+))?$/.exec(String(number)) ?? [];
  return Math.max(0, fraction.length - Number(power));
}

/** In a field for a percentage a bare number is one too when it is added, and only a number when it is multiplied. */
function combine(left: Amount, sign: string, right: Amount, inPercent: boolean): Amount {
  const [a, b] = [left.number, right.number];
  if (sign === '+' || sign === '-') {
    if (left.isPercent !== right.isPercent && !inPercent) return nothing;
    const sum = sign === '+' ? a + b : a - b;
    // `0.3 - 0.1` has no more places than its parts.
    const places = Math.min(100, Math.max(placesOf(a), placesOf(b)));
    return { number: Number(sum.toFixed(places)), isPercent: left.isPercent || right.isPercent };
  }
  if (sign === '*') {
    if (left.isPercent && right.isPercent) return { number: (a * b) / 100, isPercent: true };
    const isPercent = left.isPercent || right.isPercent;
    return isPercent && !inPercent ? { number: (a * b) / 100, isPercent: false } : { number: a * b, isPercent };
  }
  if (!right.isPercent) return { number: a / b, isPercent: left.isPercent };
  // How often it goes in is no percentage.
  if (inPercent) return nothing;
  return { number: left.isPercent ? a / b : (a / b) * 100, isPercent: false };
}

/**
 * The result of a sum with `+ - * / ( )`, as it would stand in the field. `null` when it is not finished, divides by zero or
 * has a sign that has no meaning here: a wrong number is worse than none.
 */
export function calculate(
  text: string,
  locale?: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions = {},
): number | null {
  const writing = writingOf(locale, format);
  const { inPercent } = writing;
  const plain = plainOf(text, writing, format);
  // In some languages the sign stands before the number.
  const tokens = plain.match(/%?(?:\d+\.?\d*|\.\d+)%?|[-+*/()]/g) ?? [];
  if (tokens.join('') !== plain) return null;

  let position = 0;
  const readValue = (): Amount => {
    const token = tokens[position];
    position += 1;
    if (token === '-') {
      const { number, isPercent } = readValue();
      return { number: -number, isPercent };
    }
    if (token === '(') {
      const result = readSum(1);
      if (tokens[position] !== ')') return nothing;
      position += 1;
      return result;
    }
    if (token === undefined) return nothing;
    return { number: Number(token.replaceAll('%', '')), isPercent: token.includes('%') };
  };
  const readSum = (lowest: number): Amount => {
    let left = readValue();
    for (let sign = tokens[position] ?? ''; (priority[sign] ?? 0) >= lowest; sign = tokens[position] ?? '') {
      position += 1;
      left = combine(left, sign, readSum(priority[sign]! + 1), inPercent);
    }
    return left;
  };
  const { number, isPercent } = readSum(1);
  if (position < tokens.length || !Number.isFinite(number) || (isPercent && !inPercent)) return null;
  // More than 15 digits show the faults of a computer, but not in a whole number.
  return Number.isSafeInteger(number) ? number : Number(number.toPrecision(15));
}
