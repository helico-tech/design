import type { Customer } from './customers';

/** What a view of the customers is. All of it is text, because it stands in the address. */
export interface ViewContent {
  /** As `filtersToText` writes it. */
  filter: string;
  /** A column, with a minus when the highest comes first. */
  sort: string;
  /** What the rows are grouped by, or nothing. */
  group: string;
  /** The columns that show, as `columnsToText` writes them. */
  columns: string;
}
export interface CustomerView extends ViewContent {
  id: string;
  label: string;
}

const usual = 'name.status.balance.currency.open.contact.city.lastCrossing.manager';

/** Those of the app itself. Nobody can change them. */
export const fixedViews: readonly [CustomerView, ...CustomerView[]] = [
  // Who sailed last is who calls. By name, the first page would be one family from one town.
  { id: 'all', label: 'All customers', filter: '', sort: '-lastCrossing', group: '', columns: usual },
  {
    id: 'late',
    label: 'Pay late',
    filter: 'status.is.late',
    sort: '-balance',
    // Then the amounts below each other can be compared.
    group: 'currency',
    columns: 'name.balance.contact.lastCrossing.invoice.open.manager',
  },
  {
    id: 'cases',
    label: 'Open cases',
    filter: 'open.more.0',
    sort: '-open',
    group: '',
    columns: 'name.open.status.score.contact.manager.lastCrossing',
  },
  { id: 'blocked', label: 'Blocked', filter: 'status.is.blocked', sort: '-lastCrossing', group: '', columns: usual },
];

export const statusNames: Readonly<Record<Customer['status'], string>> = {
  late: 'Pays late',
  blocked: 'Blocked',
  trial: 'Trial',
  active: 'Active',
};
