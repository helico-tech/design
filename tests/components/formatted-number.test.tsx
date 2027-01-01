import { FormattedNumber } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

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

  test('takes every format, writes the whole the same way, and gives on the rest', async () => {
    const ref = React.createRef<HTMLSpanElement>();
    await renderIn(
      design,
      <>
        <FormattedNumber
          ref={ref}
          id="load"
          title="Load"
          value={0.5}
          total={1}
          format={{ style: 'percent' }}
          locale="en-GB"
        />
        <FormattedNumber value={12.5} format={{ style: 'currency', currency: 'EUR' }} />
        <FormattedNumber value={-4} format={{ signDisplay: 'exceptZero' }} />
        <FormattedNumber id="none" value={null} total={640} />
      </>,
      { locale: 'nl-NL' },
    );
    expect(slots('formatted-number').map((number) => number.textContent.replaceAll(/\s/g, ' '))).toEqual([
      '50% of 100%',
      '€ 12,50',
      '-4',
      '–No value',
    ]);
    expect(ref.current!.matches('#load[title="Load"]')).toBe(true);
    expect(slots('formatted-number')[3]!.matches('#none[data-empty=""]')).toBe(true);
  });

  test('stays on one line where there is no room', async () => {
    await renderIn(
      design,
      <div style={{ width: 20 }}>
        <FormattedNumber value={1_234_567} total={9_000_000} locale="fr-FR" />
      </div>,
    );
    expect(slot('formatted-number').getClientRects()).toHaveLength(1);
  });

  test.each([
    ['en-GB', '{value} of {total}', 'ltr'],
    ['ar', '{value} من {total}', 'rtl'],
  ])('in %s the words stand in their own order, whichever way the page goes', async (locale, ofTotal, order) => {
    for (const direction of ['ltr', 'rtl'] as const) {
      // oxlint-disable-next-line no-await-in-loop -- One page after the other.
      const screen = await renderIn(design, <FormattedNumber value={512} total={640} />, {
        direction,
        locale,
        strings: { ofTotal },
      });
      const [value, rest] = ['value', 'rest'].map((part) => slot(`formatted-number-${part}`).getBoundingClientRect());
      expect(value!.left < rest!.left ? 'ltr' : 'rtl').toBe(order);
      // oxlint-disable-next-line no-await-in-loop -- As above.
      await screen.unmount();
    }
  });

  test('its digits and its minus stand right in a page from right to left', async () => {
    const number = <FormattedNumber value={-1234} />;
    await renderIn(design, number, { direction: 'rtl', locale: 'he-IL' });
    // In Hebrew the minus stands left of the digits, as in English. `Intl` adds the mark that does it.
    const text = document.createTreeWalker(slot('formatted-number-value'), NodeFilter.SHOW_TEXT).nextNode() as Text;
    const place = (character: string): number => {
      const range = document.createRange();
      range.setStart(text, text.data.indexOf(character));
      range.setEnd(text, text.data.indexOf(character) + 1);
      return range.getBoundingClientRect().left;
    };
    expect(place('-')).toBeLessThan(place('1'));
    expect(place('1')).toBeLessThan(place('4'));
  });

  test.each(['ltr', 'rtl'] as const)('copies the number without padding or line breaks in %s', async (direction) => {
    const examples: { value: number; format?: Intl.NumberFormatOptions; words: string }[] = [
      { value: -5.1, words: '-5.1' },
      { value: 1234, words: '1,234' },
      { value: 12.5, format: { minimumFractionDigits: 2 }, words: '12.50' },
      {
        value: 12.5,
        format: { style: 'currency', currency: 'USD', minimumFractionDigits: 1, maximumFractionDigits: 1 },
        words: '$12.5',
      },
      { value: 0.451, format: { style: 'percent', maximumFractionDigits: 1 }, words: '45.1%' },
      { value: 1200, format: { notation: 'compact' }, words: '1.2K' },
    ];
    await renderIn(
      design,
      examples.flatMap(({ value, format }) =>
        [0, 2].map((room) => (
          <FormattedNumber
            key={`${value}-${format?.style ?? ''}-${room}`}
            value={value}
            format={format}
            decimalRoom={room}
          />
        )),
      ),
      { direction, locale: 'en-US' },
    );
    const selection = getSelection()!;
    const copied = slots('formatted-number').map((number) => {
      selection.selectAllChildren(number);
      return selection.toString();
    });
    selection.removeAllRanges();
    expect(copied).toEqual(examples.flatMap(({ words }) => [words, words]));
  });

  test.each(['en-GB', 'ar-EG'])(
    'decimal room keeps the point after the integer in %s, in an RTL page',
    async (locale) => {
      await renderIn(design, <FormattedNumber value={123.4} decimalRoom={3} />, { direction: 'rtl', locale });
      const number = slot('formatted-number-value').firstChild!;
      const [integer, point, fraction] = new Intl.NumberFormat(locale).formatToParts(123.4);
      const center = (index: number): number => {
        const part = document.createRange();
        part.setStart(number, index);
        part.setEnd(number, index + 1);
        const box = part.getBoundingClientRect();
        return box.left + box.width / 2;
      };
      expect(number.textContent).toBe(integer!.value + point!.value + fraction!.value);
      expect(center(integer!.value.length - 1)).toBeLessThan(center(integer!.value.length));
      expect(center(integer!.value.length)).toBeLessThan(center(integer!.value.length + point!.value.length));
      expect(slot('formatted-number-room')).toHaveAttribute('aria-hidden', 'true');
      const selection = getSelection()!;
      selection.selectAllChildren(slot('formatted-number-value'));
      const copied = selection.toString();
      selection.removeAllRanges();
      expect(copied).toBe(new Intl.NumberFormat(locale).format(123.4));
    },
  );

  test('what is missing is a dash, also as a total, and a small loss is not "-0"', async () => {
    await renderIn(
      design,
      <>
        <FormattedNumber value={Number.NaN} />
        <FormattedNumber value={512} total={Number.NaN} />
        <FormattedNumber value={512} total={null} />
        <FormattedNumber value={-0.2} format={{ maximumFractionDigits: 0 }} />
        <FormattedNumber value={-0} />
        <FormattedNumber value={-5} />
      </>,
      { locale: 'en-US' },
    );
    expect(slots('formatted-number').map((number) => number.textContent)).toEqual([
      '–No value',
      '512',
      '512',
      '0',
      '0',
      '-5',
    ]);
  });
});

test('an app with a format for each value does not keep them all', async () => {
  const made = vi.spyOn(Intl, 'NumberFormat');
  const format = (place: number): Intl.NumberFormatOptions => ({
    minimumIntegerDigits: 1 + (place % 20),
    maximumFractionDigits: Math.floor(place / 20),
  });
  const show = (places: readonly number[]): React.ReactElement => (
    <>
      {places.map((place) => (
        <FormattedNumber key={place} value={1} format={format(place)} />
      ))}
    </>
  );
  const madeFor = (place: number): number =>
    made.mock.calls.filter(([, options]) => {
      const { minimumIntegerDigits, maximumFractionDigits } = format(place);
      return (
        options?.minimumIntegerDigits === minimumIntegerDigits &&
        options?.maximumFractionDigits === maximumFractionDigits
      );
    }).length;
  // A locale that no other test uses, so that nothing is made yet.
  const screen = await renderAgainIn(designs[0]!, show([7]), { locale: 'fr-CA' });
  expect(madeFor(7)).toBe(1);
  await screen.rerender(show(Array.from({ length: 260 }, (_, place) => place + 20)));
  await screen.rerender(show([7]));
  expect(madeFor(7)).toBe(2);
  made.mockRestore();
});
