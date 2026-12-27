/** What a row of page numbers shows: always as many things, so that a link stays under the pointer. */
export type PageEntry = number | 'gap-end' | 'gap-start';

const from = (first: number, last: number): number[] =>
  Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);

/** The first page, the last one and the open one with one at each side: 1 … 6 7 8 … 20. A gap is at least two pages. */
export function pageNumbers(page: number, count: number): readonly PageEntry[] {
  if (count <= 7) return from(1, count);
  if (page <= 4) return [...from(1, 5), 'gap-end', count];
  if (page >= count - 3) return [1, 'gap-start', ...from(count - 4, count)];
  return [1, 'gap-start', ...from(page - 1, page + 1), 'gap-end', count];
}
