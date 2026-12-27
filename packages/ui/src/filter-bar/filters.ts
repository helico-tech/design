/*
 * Filters as plain data. Without React, because an app also needs them for the address, for a server and for a saved view.
 */

/** How a filter compares. The words are in `strings`. */
export type FilterTest = 'contains' | 'empty' | 'is' | 'isNot' | 'less' | 'more' | 'notContains' | 'notEmpty';

/** One filter. With several values `is` means any of them, and `isNot` none of them. */
export interface Filter {
  /** The id of the field. */
  field: string;
  test: FilterTest;
  /** Empty for `empty` and `notEmpty`. A number is text too, with a point. */
  values: readonly string[];
}

export type FilterKind = 'choice' | 'number' | 'text';

export const filterTests: Readonly<Record<FilterKind, readonly FilterTest[]>> = {
  choice: ['is', 'isNot', 'empty', 'notEmpty'],
  text: ['contains', 'notContains', 'is', 'isNot', 'empty', 'notEmpty'],
  number: ['is', 'isNot', 'more', 'less', 'empty', 'notEmpty'],
};

const allTests: ReadonlySet<string> = new Set(Object.values(filterTests).flat());
const needsNoValue = (test: FilterTest): boolean => test === 'empty' || test === 'notEmpty';
/** One that asks something. While people still choose the value it does not. */
export const isWholeFilter = ({ test, values }: Filter): boolean => needsNoValue(test) || values.length > 0;

const escape = (text: string): string => text.replaceAll(/[%~.,]/g, (sign) => `%${sign.charCodeAt(0).toString(16)}`);
/** Something that people changed in the address is no reason to fail. */
const unescape = (text: string): string =>
  text.replaceAll(/%(25|7e|2e|2c)/g, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)));

/** Short text for the address: `status.is.late,failed~mass.more.500`. */
export const filtersToText = (filters: readonly Filter[]): string =>
  filters
    .filter(isWholeFilter)
    .map(({ field, test, values }) => `${escape(field)}.${test}.${values.map(escape).join(',')}`)
    .join('~');

/**
 * Leaves out what it cannot read. It does not know the fields of the app: leave out the filters of one that is gone, or the
 * list is empty and no chip says why.
 */
export function textToFilters(text: string): Filter[] {
  return text.split('~').flatMap((one) => {
    const [field = '', test = '', values = ''] = one.split('.');
    if (field === '' || !allTests.has(test)) return [];
    const filter: Filter = {
      field: unescape(field),
      test: test as FilterTest,
      values: values === '' ? [] : values.split(',').map(unescape),
    };
    return isWholeFilter(filter) ? [filter] : [];
  });
}

type Fact = number | string | readonly string[] | null | undefined;

const contains = (one: string, value: string): boolean => one.toLowerCase().includes(value.toLowerCase());

function passes({ test, values }: Filter, fact: Fact): boolean {
  const facts = fact === null || fact === undefined || fact === '' ? [] : Array.isArray(fact) ? fact : [String(fact)];
  const has = (wanted: (one: string, value: string) => boolean): boolean =>
    facts.some((one) => values.some((value) => wanted(one, value)));
  switch (test) {
    case 'empty':
      return facts.length === 0;
    case 'notEmpty':
      return facts.length > 0;
    case 'is':
      return has((one, value) => one === value);
    case 'isNot':
      return !has((one, value) => one === value);
    case 'contains':
      return has(contains);
    case 'notContains':
      return !has(contains);
    case 'more':
      return has((one, value) => Number(one) > Number(value));
    case 'less':
      return has((one, value) => Number(one) < Number(value));
  }
}

/** Whether something passes all filters, for a list that is complete in the browser. `factOf` gives what a field is about. */
export const passesFilters = (filters: readonly Filter[], factOf: (field: string) => Fact): boolean =>
  filters.every((filter) => !isWholeFilter(filter) || passes(filter, factOf(filter.field)));
