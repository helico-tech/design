import { FormattedNumber, Text } from '@helico-tech/ui';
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
    </>
  );
}
