import { FormattedNumber, Table, type TableColumn, Text } from '@helico-tech/ui';
import { euros, percent } from '../../data/formats';
import { Matrix, Panel } from '../../kit/matrix';

const formats = {
  number: undefined,
  money: euros,
  percent: { ...percent, maximumFractionDigits: 1 },
  change: { signDisplay: 'exceptZero' },
  short: { notation: 'compact' },
} as const satisfies Record<string, Intl.NumberFormatOptions | undefined>;
const names = ['number', 'money', 'percent', 'change', 'short'] as const;

/** Yen have no digits behind the point, euros two and dinars three. */
const amounts = [
  { currency: 'JPY', value: 1200 },
  { currency: 'EUR', value: 80.5 },
  { currency: 'KWD', value: 3.125 },
  { currency: 'USD', value: null },
] as const;
type Amount = (typeof amounts)[number];
const columns: readonly TableColumn<Amount>[] = [
  { id: 'currency', header: 'Currency', cell: ({ currency }) => currency },
  {
    id: 'value',
    header: 'Amount',
    align: 'end',
    cell: ({ currency, value }) => (
      <FormattedNumber
        value={value}
        format={{ style: 'currency', currency, currencyDisplay: 'code' }}
        decimalRoom={3}
      />
    ),
  },
];

export default function FormattedNumberKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Formats and languages" rows={names} columns={['en-GB', 'nl-NL', 'de-DE', 'ar-EG']}>
        {(name, locale) => (
          <FormattedNumber value={name === 'percent' ? 0.8125 : 12_345.6} format={formats[name]} locale={locale} />
        )}
      </Matrix>
      <Panel title="Out of a whole, and without a value">
        <Text>
          <FormattedNumber value={512} total={640} />
        </Text>
        <Text>
          <FormattedNumber value={null} />
        </Text>
      </Panel>
      <Panel title="Points below each other">
        <Table label="Amounts" columns={columns} rows={amounts} getRowId={({ currency }) => currency} />
      </Panel>
    </>
  );
}
