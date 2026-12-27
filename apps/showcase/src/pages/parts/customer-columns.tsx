import { FormattedNumber, StatusIcon } from '@helico-tech/ui';
import type { DataTableColumn } from '@helico-tech/ui/table';
import { currencyDigits, type Customer } from '../../data/customers';
import { percent } from '../../data/formats';

const states = {
  active: <StatusIcon status="ok">Active</StatusIcon>,
  blocked: <StatusIcon status="failed">Blocked</StatusIcon>,
  late: <StatusIcon status="late">Pays late</StatusIcon>,
  trial: <StatusIcon status="todo">Trial</StatusIcon>,
} as const;

type TextKey = { [Key in keyof Customer]: Customer[Key] extends string ? Key : never }[keyof Customer];
type NumberKey = 'cancelled' | 'crossings' | 'limit' | 'open' | 'people' | 'score' | 'vehicles';

const text = (id: TextKey, header: string, size = 140): DataTableColumn<Customer> => ({
  id,
  header,
  size,
  cell: (customer) => customer[id],
  sortBy: (customer) => customer[id],
});
const number = (id: NumberKey, header: string, size = 120): DataTableColumn<Customer> => ({
  id,
  header,
  size,
  align: 'end',
  cell: (customer) => <FormattedNumber value={customer[id]} />,
  sortBy: (customer) => customer[id],
});
/** The currency has a column of its own, so that the points stand below each other also where "kr" stands behind a number. */
const money = (id: 'balance' | 'turnover', header: string): DataTableColumn<Customer> => ({
  id,
  header,
  size: 150,
  align: 'end',
  cell: (customer) => {
    const digits = currencyDigits[customer.currency];
    return (
      <FormattedNumber
        value={customer[id]}
        format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
        decimalRoom={3}
      />
    );
  },
  sortBy: (customer) => customer[id],
});

/** All 24 facts about a customer. */
export const customerColumns: readonly DataTableColumn<Customer>[] = [
  { ...text('name', 'Customer', 260), rowHeader: true },
  {
    id: 'status',
    header: 'Status',
    size: 130,
    aside: true,
    cell: ({ status }) => states[status],
    sortBy: ({ status }) => status,
  },
  { ...text('currency', 'Currency', 140), hideInBlocks: true },
  money('balance', 'Balance'),
  { ...text('contact', 'Contact'), edit: { value: ({ contact }) => contact } },
  text('city', 'City'),
  ...[
    text('country', 'Country'),
    text('plan', 'Plan', 110),
    money('turnover', 'Turnover'),
    number('limit', 'Limit'),
    number('crossings', 'Crossings'),
    number('cancelled', 'Cancelled'),
    number('vehicles', 'Vehicles'),
    number('people', 'People'),
    {
      id: 'discount',
      header: 'Discount',
      size: 120,
      align: 'end' as const,
      cell: ({ discount }: Customer) => <FormattedNumber value={discount} format={percent} />,
      sortBy: ({ discount }: Customer) => discount,
    },
    text('since', 'Customer since', 170),
    text('lastCrossing', 'Last crossing', 170),
    text('invoice', 'Last invoice', 160),
    text('terminal', 'Terminal', 120),
    text('route', 'Route', 200),
    text('manager', 'Manager'),
    number('score', 'Score'),
    number('open', 'Open cases', 150),
    text('id', 'Number', 110),
  ].map((column) => Object.assign(column, { hideInBlocks: true })),
];
