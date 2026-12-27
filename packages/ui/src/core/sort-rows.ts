import { collator } from './locale';

/** What a column sorts by. */
export type SortValue = Date | number | string | null | undefined;

const isMissing = (value: SortValue): boolean =>
  value === null ||
  value === undefined ||
  value === '' ||
  Number.isNaN(value) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

/** Rows without a value come last in both directions, and rows with the same value keep their order. */
export function sortedBy<Row>(
  rows: readonly Row[],
  by: (row: Row) => SortValue,
  direction: 'ascending' | 'descending',
  locale: Intl.LocalesArgument,
): readonly Row[] {
  const words = collator(locale);
  const sign = direction === 'ascending' ? 1 : -1;
  return rows
    .map((row) => ({ row, value: by(row) }))
    .toSorted((a, b) => {
      const missing = Number(isMissing(a.value)) - Number(isMissing(b.value));
      if (missing !== 0 || isMissing(a.value)) return missing;
      const [first, second] = [a.value, b.value];
      return (
        sign *
        (typeof first === 'string' && typeof second === 'string'
          ? words.compare(first, second)
          : Number(first) - Number(second))
      );
    })
    .map(({ row }) => row);
}
