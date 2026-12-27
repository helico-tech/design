import { useDesign } from '../design/provider';
import { useHydrated } from './use-hydrated';

/**
 * The language for numbers and times: the one of the component, else the one of the `DesignProvider`, else the one of the
 * browser. A server does not know the last one, so the HTML of a server has English until React has started.
 */
export function useLocale(own?: Intl.LocalesArgument): Intl.LocalesArgument {
  const { locale } = useDesign();
  const hydrated = useHydrated();
  return own ?? locale ?? (hydrated ? undefined : 'en-US');
}

/** A table of 500 rows needs the same formatter 500 times, and to make one takes longer than to use it. */
function remember<Options, Formatter>(
  make: (locale: Intl.LocalesArgument, options: Options | undefined) => Formatter,
): (locale: Intl.LocalesArgument, options?: Options) => Formatter {
  const made = new Map<string, Formatter>();
  return (locale, options) => {
    const key = `${String(locale)} ${JSON.stringify(options)}`;
    const known = made.get(key);
    if (known) return known;
    const formatter = make(locale, options);
    // An app with a new format for each value would otherwise keep them all.
    if (made.size > 200) made.clear();
    made.set(key, formatter);
    return formatter;
  };
}

/** `negative`: a small loss that is rounded is 0, and not -0. */
export const numberFormatter: (locale: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) => Intl.NumberFormat =
  remember((locale, options) => new Intl.NumberFormat(locale, { signDisplay: 'negative', ...options }));

export const dateFormatter: (
  locale: Intl.LocalesArgument,
  options?: Intl.DateTimeFormatOptions,
) => Intl.DateTimeFormat = remember((locale, options) => new Intl.DateTimeFormat(locale, options));

export const relativeFormatter: (
  locale: Intl.LocalesArgument,
  options?: Intl.RelativeTimeFormatOptions,
) => Intl.RelativeTimeFormat = remember((locale, options) => new Intl.RelativeTimeFormat(locale, options));

/** Orders text as people of that language expect, with 9 before 10. */
export const collator: (locale: Intl.LocalesArgument, options?: Intl.CollatorOptions) => Intl.Collator = remember(
  (locale, options) => new Intl.Collator(locale, { numeric: true, ...options }),
);

/** `fill('{count} more', { count: '3' })`. */
export const fill = (text: string, values: Readonly<Record<string, string>>): string =>
  text.replaceAll(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
