import type { Filter, FilterField } from '@helico-tech/ui';
import { addressOf, navigate } from '../../settings';

/** Asks something else on the same page. It is a step in the history, so Back gives the question of before. */
export const ask = (change: Readonly<Record<string, string | null>>): void =>
  navigate(addressOf(location.pathname, change));

/** Without what the page does not know: nobody could see why the answer is empty. For a link that is old or has a mistake. */
export const knownFilters = (filters: readonly Filter[], fields: readonly FilterField[]): readonly Filter[] =>
  filters.filter((filter) => {
    const field = fields.find(({ id }) => id === filter.field);
    if (!field || (field.tests && !field.tests.includes(filter.test))) return false;
    return !field.items || filter.values.every((value) => field.items!.some((item) => item.value === value));
  });

/** Only this value of the field, whatever was asked of it before. */
export const onlyValue = (filters: readonly Filter[], field: string, value: string): readonly Filter[] => [
  ...filters.filter((filter) => filter.field !== field),
  { field, test: 'is', values: [value] },
];

/** All but this value. One that people chose before is no choice any more. */
export function withoutValue(filters: readonly Filter[], field: string, value: string): readonly Filter[] {
  const others = filters.flatMap((filter) => {
    if (filter.field !== field || filter.test !== 'is') return filter;
    const values = filter.values.filter((one) => one !== value);
    return values.length > 0 ? { ...filter, values } : [];
  });
  if (others.some((filter) => filter.field === field && filter.test === 'is')) return others;
  const left = others.find((filter) => filter.field === field && filter.test === 'isNot');
  const next: Filter = { field, test: 'isNot', values: [...(left?.values ?? []), value] };
  return left ? others.map((filter) => (filter === left ? next : filter)) : [...others, next];
}
