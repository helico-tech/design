import { useDesign } from '../design/provider';
import { fill, numberFormatter, useLocale } from './locale';
import { partOf } from './part';

/** What a meter or progress writes beside its line. */
export type ShownValue = 'none' | 'percent' | 'total' | 'value';

export interface ValueText {
  /** From 0 to 1. */
  part: number;
  /** As people hear it, also when nothing shows. */
  text: string;
}

/** The value in words: "80%", "512" or "512 of 640". */
export function useValueText(
  value: number,
  min: number,
  max: number,
  shown: ShownValue,
  format: Intl.NumberFormatOptions | undefined,
): ValueText {
  const { strings } = useDesign();
  const locale = useLocale();
  const part = partOf(value, min, max);
  const write = (one: number): string => numberFormatter(locale, format).format(one);
  // As from a server that does not know it. "NaN" is no word, and 0 would be a lie.
  if (!Number.isFinite(value)) return { part, text: strings.noValue };
  if (shown === 'total' && Number.isFinite(max))
    return { part, text: fill(strings.ofTotal, { value: write(value), total: write(max) }) };
  if (shown === 'value' || shown === 'total' || (shown === 'none' && format)) return { part, text: write(value) };
  // Rounded down, or 639 of 640 would be full. A computer makes 28.999999999999996 of 0.29 * 100, and that is 29.
  return { part, text: numberFormatter(locale, { style: 'percent' }).format(Math.floor(part * 100 + 1e-9) / 100) };
}
