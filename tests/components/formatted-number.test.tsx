import { FormattedNumber } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('FormattedNumber in $id', (design) => {
  test('follows the language of the page, and its own first', async () => {
    await renderIn(
      design,
      <>
        <FormattedNumber value={12_345.6} />
        <FormattedNumber value={12_345.6} locale="en-GB" />
      </>,
      { locale: 'de-DE' },
    );
    expect(slots('formatted-number').map((number) => number.textContent)).toEqual(['12.345,6', '12,345.6']);
  });

  test('0 is a number, and nothing is a dash that people can hear', async () => {
    await renderIn(
      design,
      <>
        <FormattedNumber value={0} />
        <FormattedNumber value={null} />
        <FormattedNumber value={undefined} />
        <FormattedNumber value={Number.NaN} />
      </>,
    );
    expect(slots('formatted-number').map((number) => number.textContent)).toEqual([
      '0',
      ...Array.from({ length: 3 }, () => '–No value'),
    ]);
  });

  test('a language may say the whole first', async () => {
    await renderIn(design, <FormattedNumber value={3} total={12} />, { strings: { ofTotal: '{total}中{value}' } });
    expect(slot('formatted-number').textContent).toBe('12中3');
    expect(slot('formatted-number-value').textContent).toBe('3');
  });
});
