import { Dialog, Label, NumberField, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { calculate, isSum } from '../../packages/ui/src/number-field/calculate';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

test.each([
  ['1+2*3', 7],
  ['(1+2)*3', 9],
  ['100/3', 33.3333333333333],
  ['10-2-3', 5],
  ['16/4/2', 2],
  ['-3+5', 2],
  ['2*-3', -6],
  ['-(2+1)', -3],
  ['0.1+0.2', 0.3],
  ['1234567890.12-1234567890.1', 0.02],
  ['1234567890123+1', 1_234_567_890_124],
  ['12345678901.25+1', 12_345_678_902.25],
  ['9007199254740990+1', Number.MAX_SAFE_INTEGER],
  ['2x3', 6],
  ['１００／４', 25],
  ['100:4', 25],
  ['50*10%', 5],
  ['10/50%', 20],
  ['.5*4', 2],
  ['1,000/4', 250],
  ['6 × 2 ÷ 3 − 1', 3],
  ['5.', 5],
  ['5.*2', 10],
  ['4/0', null],
  ['4+', null],
  ['(4+1', null],
  ['4+1)', null],
  ['4 apples', null],
  ['2^3', null],
  ['1.2.3+1', null],
  ['2(3+4)', null],
  ['100+10%', null],
  ['10%', null],
  ['', null],
])('%s is %s', (sum, result) => {
  expect(calculate(sum, 'en-US')).toBe(result);
});

test('a sum reads the comma as its language does', () => {
  expect(calculate('1.000,5*2', 'nl-NL')).toBe(2001);
  expect(calculate('5,*2', 'nl-NL')).toBe(10);
  expect(calculate('1,5*2', 'en-US')).toBe(30);
  expect(calculate('1’000/4', 'de-CH')).toBe(250);
});

test.each<[sum: string, result: number | null, locale: string, format: Intl.NumberFormatOptions]>([
  ['50%/2', 25, 'en-US', { style: 'percent' }],
  ['50%+10', 60, 'en-US', { style: 'percent' }],
  ['2*50%', 100, 'en-US', { style: 'percent' }],
  ['50%*50%', 25, 'en-US', { style: 'percent' }],
  ['100/50%', null, 'en-US', { style: 'percent' }],
  ['%50/2', 25, 'tr-TR', { style: 'percent' }],
  ['50%/2', 25, 'en-US', { style: 'unit', unit: 'percent' }],
  ['100 km/h/3', 33.3333333333333, 'en-US', { style: 'unit', unit: 'kilometer-per-hour' }],
  ['1 mile+2 miles', 3, 'en-US', { style: 'unit', unit: 'mile', unitDisplay: 'long' }],
  ['100,00 €/8', 12.5, 'de-DE', { style: 'currency', currency: 'EUR' }],
  ['-$1,100.00/4', -275, 'en-US', { style: 'currency', currency: 'USD' }],
  ['($100.00)/4', -25, 'en-US', { style: 'currency', currency: 'USD', currencySign: 'accounting' }],
  ['€ 1.234,50*2', 2469, 'de-AT', { style: 'currency', currency: 'EUR' }],
  ['1.2K/2', null, 'en-US', { notation: 'compact' }],
  ['١٠٠/٤', 25, 'ar-EG', {}],
  ['100/4', 25, 'ar-EG', {}],
  ['۱۰۰÷۴', 25, 'fa-IR', {}],
  ['१००/४', 25, 'mr-IN', {}],
])('%s is %s in %s with %o', (sum, result, locale, format) => {
  expect(isSum(sum, locale, format)).toBe(true);
  expect(calculate(sum, locale, format)).toBe(result);
});

test.each<[text: string, locale: string, format: Intl.NumberFormatOptions]>([
  ['-5', 'en-US', {}],
  ['50%', 'en-US', { style: 'percent' }],
  ['100 km/h', 'en-US', { style: 'unit', unit: 'kilometer-per-hour' }],
  ['($100.00)', 'en-US', { style: 'currency', currency: 'USD', currencySign: 'accounting' }],
  ['-100,00 €', 'de-DE', { style: 'currency', currency: 'EUR' }],
])('%s is only a number in %s with %o', (text, locale, format) => {
  expect(isSum(text, locale, format)).toBe(false);
});

describe.each(designs)('NumberField in $id', (design) => {
  test('takes a sum, in the way of writing of its language', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <NumberField
          aria-label="Load"
          expression
          locale="nl-NL"
          max={1000}
          onValueChange={onValueChange}
          onValueCommitted={onValueCommitted}
        />
        <button type="button">Elsewhere</button>
      </>,
    );
    const input = screen.getByRole('textbox', { name: 'Load' });
    await input.click();
    await userEvent.keyboard('(1,5+4)*2');
    await expect.element(input).toHaveValue('(1,5+4)*2');
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('11');
    await userEvent.clear(input);
    await userEvent.keyboard('10/4');
    await screen.getByText('Elsewhere').click();
    await expect.element(input).toHaveValue('2,5');
    expect(onValueChange).toHaveBeenLastCalledWith(2.5);
    expect(onValueCommitted).toHaveBeenLastCalledWith(2.5);
    // A sum without an answer leaves the last number.
    await input.click();
    // Not with the key End, which goes to `max`.
    (input.element() as HTMLInputElement).setSelectionRange(3, 3);
    await userEvent.keyboard('/0');
    await screen.getByText('Elsewhere').click();
    await settle();
    await expect.element(input).toHaveValue('2,5');
  });

  test('forgets a sum with Escape and with a reset of the form', async () => {
    const screen = await renderIn(
      design,
      <form>
        <NumberField aria-label="Load" expression defaultValue={8} />
        <button type="reset">Undo</button>
      </form>,
    );
    const input = screen.getByRole('textbox', { name: 'Load' });
    await input.click();
    await userEvent.keyboard('{End}/3');
    await expect.element(input).toHaveValue('8/3');
    await userEvent.keyboard('{Escape}');
    await expect.element(input).toHaveValue('8');
    await userEvent.keyboard('{End}*2');
    await screen.getByText('Undo').click();
    await settle();
    await expect.element(input).toHaveValue('8');
  });

  test('says in the words of the app what it is, also when the value is mixed', async () => {
    const screen = await renderIn(design, <NumberField aria-label="Width" mixed unit="px" scrubLabel="W" />, {
      strings: { increase: 'Meer', decrease: 'Minder', numberField: 'Getalveld', mixed: 'Gemengd' },
    });
    const input = screen.getByRole('textbox', { name: 'Width' });
    await expect.element(input).toHaveAttribute('aria-roledescription', 'Getalveld');
    await expect.element(input).toHaveAttribute('placeholder', 'Gemengd');
    await expect.element(input).toHaveAccessibleDescription('px');
    // A design may keep the buttons out of view, and then nobody hears them.
    const isShown = slot('number-field-increase').checkVisibility();
    await expect.element(screen.getByRole('button', { name: 'Meer', includeHidden: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Minder' }).elements()).toHaveLength(isShown ? 1 : 0);
    expect(isShown).toBe(design.id !== 'lampblack');
  });

  test('starts at its lowest number when a mixed value is stepped', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Label htmlFor="width">Width</Label>
        <NumberField id="width" mixed min={5} onValueChange={onValueChange} />
      </>,
    );
    await screen.getByText('Width').click();
    await expect.element(screen.getByRole('textbox', { name: 'Width' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith(5);
  });

  test('steps with the arrow keys, further with Shift, less with Alt, and to its ends', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <NumberField aria-label="Speed" defaultValue={20} min={0} max={45} onValueChange={onValueChange} />,
    );
    await screen.getByRole('textbox').click();
    const steps = [
      ['{ArrowUp}', 21],
      ['{ArrowDown}', 20],
      ['{Shift>}{ArrowUp}{/Shift}', 30],
      ['{Alt>}{ArrowUp}{/Alt}', 30.1],
      ['{End}', 45],
      ['{Home}', 0],
    ] as const;
    for (const [keys, value] of steps) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await userEvent.keyboard(keys);
      expect(onValueChange).toHaveBeenLastCalledWith(value);
    }
    onValueChange.mockClear();
    await userEvent.keyboard('{ArrowDown}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('keeps to its range and to numbers, and is `null` when it is empty', async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const screen = await renderIn(
      design,
      <NumberField aria-label="Berths" max={480} onValueChange={onValueChange} onValueCommitted={onValueCommitted} />,
    );
    const input = screen.getByRole('textbox');
    await input.click();
    await userEvent.keyboard('a6b12');
    await expect.element(input).toHaveValue('612');
    await pressTab();
    await expect.element(input).toHaveValue('480');
    expect(onValueCommitted).toHaveBeenLastCalledWith(480);
    await userEvent.clear(input);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  test('shows only what the parent gives it when it is controlled', async () => {
    function Even(): React.ReactElement {
      const [value, setValue] = React.useState<number | null>(2);
      return <NumberField aria-label="Berths" value={value} onValueChange={(next) => setValue((next ?? 0) * 2)} />;
    }
    const screen = await renderIn(design, <Even />);
    await screen.getByRole('textbox').click();
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(screen.getByRole('textbox')).toHaveValue('6');
  });

  test('steps with its buttons, also while one is held, and Tab goes past them', async () => {
    const screen = await renderIn(
      design,
      <>
        <NumberField aria-label="Speed" defaultValue={5} max={8} />
        <button type="button">Next</button>
      </>,
    );
    const input = screen.getByRole('textbox');
    await input.click();
    await pressTab();
    await expect.element(screen.getByText('Next')).toHaveFocus();
    // Lampblack keeps the buttons out of view.
    const [increase] = slots('number-field-increase');
    if (!increase!.checkVisibility()) return;
    await userEvent.click(increase!);
    await expect.element(input).toHaveValue('6');
    await userEvent.click(slot('number-field-decrease'));
    await expect.element(input).toHaveValue('5');
    const press = { bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: 'mouse' };
    increase!.dispatchEvent(new PointerEvent('pointerdown', press));
    await expect.element(input).toHaveValue('8');
    globalThis.dispatchEvent(new PointerEvent('pointerup', press));
    await expect.element(screen.getByRole('button', { name: 'Increase' })).toBeDisabled();
  });

  test('gives the form a bare number', async () => {
    const screen = await renderIn(
      design,
      <form>
        <NumberField
          aria-label="Fare"
          name="fare"
          locale="nl-NL"
          format={{ style: 'currency', currency: 'EUR' }}
          defaultValue={1249.5}
        />
      </form>,
    );
    await expect.element(screen.getByRole('textbox')).toHaveValue('€\u00A01.249,50');
    expect(new FormData(document.querySelector('form')!).getAll('fare')).toEqual(['1249.5']);
  });

  test('sends the form with the second Enter of a sum, and tells once that people left', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const onBlur = vi.fn();
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <NumberField aria-label="Load" expression onBlur={onBlur} />
        <button type="submit">Send</button>
      </form>,
    );
    const input = screen.getByRole('textbox');
    await input.click();
    await userEvent.keyboard('2*');
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('2*');
    await userEvent.keyboard('4{Enter}');
    await expect.element(input).toHaveValue('8');
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledOnce();
    await userEvent.keyboard('+1');
    await pressTab();
    await expect.element(input).toHaveValue('9');
    expect(onBlur).toHaveBeenCalledOnce();
  });

  test('gives the result of a sum before a button steps', async () => {
    const screen = await renderIn(design, <NumberField aria-label="Load" expression defaultValue={10} />);
    const input = screen.getByRole('textbox');
    const [increase] = slots('number-field-increase');
    if (!increase!.checkVisibility()) return;
    await userEvent.fill(input, '10/4');
    await userEvent.click(increase!);
    await expect.element(input).toHaveValue('2.5');
    await userEvent.click(increase!);
    await expect.element(input).toHaveValue('3.5');
  });

  test('has no buttons when nothing can change, or when the app does not want them', async () => {
    const screen = await renderIn(
      design,
      <>
        <NumberField aria-label="Read" readOnly defaultValue={4} />
        <NumberField aria-label="Bare" stepper={false} />
        <NumberField aria-label="Cell" appearance="cell" />
        <NumberField aria-label="Off" disabled defaultValue={4} />
      </>,
    );
    expect(slots('number-field-stepper')).toHaveLength(1);
    await screen.getByRole('textbox', { name: 'Read' }).click();
    await userEvent.keyboard('{ArrowUp}7');
    await expect.element(screen.getByRole('textbox', { name: 'Read' })).toHaveValue('4');
    await expect.element(screen.getByRole('textbox', { name: 'Off' })).toBeDisabled();
  });

  // Firefox and WebKit have no movement of the pointer in a test: the browser locks it while people drag.
  test.runIf(server.browser === 'chromium')('changes while people drag its label', async () => {
    const onValueCommitted = vi.fn();
    const screen = await renderIn(
      design,
      <NumberField aria-label="Width" defaultValue={320} scrubLabel="W" onValueCommitted={onValueCommitted} />,
    );
    const label = slot('number-field-scrub');
    const pointer = { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse' };
    label.dispatchEvent(new PointerEvent('pointerdown', pointer));
    await expect.poll(() => label.dataset['dragging']).toBe('');
    for (let moved = 0; moved < 10; moved += 1)
      globalThis.dispatchEvent(new PointerEvent('pointermove', { ...pointer, movementX: 2 }));
    await expect
      .poll(() => Number((screen.getByRole('textbox').element() as HTMLInputElement).value))
      .toBeGreaterThan(320);
    globalThis.dispatchEvent(new PointerEvent('pointerup', pointer));
    await expect.poll(() => label.dataset['dragging']).toBeUndefined();
    expect(onValueCommitted).toHaveBeenCalledOnce();
  });

  test('stands its number and its unit on one line', async () => {
    if (design.id === 'plain') return;
    await renderIn(
      design,
      <>
        {(['xs', 'sm', 'md', 'lg'] as const).map((size) => (
          <NumberField key={size} aria-label={size} size={size} defaultValue={18} unit="px" />
        ))}
      </>,
    );
    for (const [index, unit] of slots('number-field-unit').entries()) {
      const input = slots('number-field-input')[index]!;
      const [a, b] = [input.getBoundingClientRect(), unit.getBoundingClientRect()];
      expect(Math.abs(a.top + a.height / 2 - (b.top + b.height / 2))).toBeLessThanOrEqual(2);
    }
  });

  test.each<
    [locale: string, format: Intl.NumberFormatOptions, value: number, typed: string, text: string, sent: number]
  >([
    ['en-US', { style: 'percent' }, 0.5, '/2', '25%', 0.25],
    ['en-US', { style: 'unit', unit: 'kilometer' }, 100, '/4', '25 km', 25],
    ['en-US', { style: 'unit', unit: 'kilometer-per-hour' }, 100, '/4', '25 km/h', 25],
    ['de-DE', { style: 'currency', currency: 'EUR' }, 100, '/8', '12,50\u00A0€', 12.5],
    ['en-US', { style: 'currency', currency: 'USD' }, 100, 'x3', '$300.00', 300],
    ['ar-EG', {}, 100, '/4', '٢٥', 25],
    ['ja-JP', { numberingSystem: 'fullwide' }, 100, '/4', '２５', 25],
    ['en-US', {}, 1_234_567_890_123, '+1', '1,234,567,890,124', 1_234_567_890_124],
  ])('takes a sum behind a number in %s with %o', async (locale, format, value, typed, text, sent) => {
    const screen = await renderIn(
      design,
      <form>
        <NumberField aria-label="A" name="a" expression locale={locale} format={format} defaultValue={value} />
      </form>,
    );
    const input = screen.getByRole('textbox');
    await input.click();
    const element = input.element() as HTMLInputElement;
    element.setSelectionRange(element.value.length, element.value.length);
    await userEvent.keyboard(`${typed}{Enter}`);
    await expect.element(input).toHaveValue(text);
    expect(new FormData(document.querySelector('form')!).get('a')).toBe(String(sent));
  });

  test('keeps a sum that it cannot read, marks it and does not send it', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <NumberField aria-label="Load" name="load" expression defaultValue={7} />
      </form>,
    );
    const input = screen.getByRole('textbox');
    await userEvent.fill(input, '2');
    await userEvent.keyboard('^3');
    await expect.element(input).toHaveValue('2^3');
    await expect.element(input).toBeValid();
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('2^3');
    await expect.element(input).toBeInvalid();
    expect(slot('field-frame').dataset['invalid']).toBe('');
    await userEvent.keyboard('{Backspace}{Backspace}*3');
    await expect.element(input).toBeValid();
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('6');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('reads a sum that people paste', async () => {
    const screen = await renderIn(
      design,
      <>
        <TextField aria-label="From" defaultValue="100/4" />
        <NumberField aria-label="Load" expression defaultValue={7} />
      </>,
    );
    await screen.getByRole('textbox', { name: 'From' }).click();
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await userEvent.copy();
    const input = screen.getByRole('textbox', { name: 'Load' });
    await input.click();
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await userEvent.paste();
    await expect.element(input).toHaveValue('100/4');
    await userEvent.keyboard('{Enter}');
    await expect.element(input).toHaveValue('25');
  });

  test('ends a sum before the dialog around it closes', async () => {
    const screen = await renderIn(
      design,
      <Dialog defaultOpen title="Berth">
        <NumberField aria-label="Load" expression defaultValue={7} />
      </Dialog>,
    );
    const input = screen.getByRole('textbox');
    await input.click();
    // In a design with the number at the end, a press in the middle puts the caret in front of it.
    await userEvent.keyboard('{ArrowRight}+1{Escape}');
    await expect.element(input).toHaveValue('7');
    await expect.element(screen.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => screen.getByRole('dialog').elements()).toEqual([]);
  });

  test('shows a number that the app sets while people type, but waits with an answer to what they type', async () => {
    const onValueChange = vi.fn();
    const onBlur = vi.fn();
    let setFromApp: (value: number | null) => void = () => undefined;
    function Page(): React.ReactElement {
      const [value, setValue] = React.useState<number | null>(8);
      setFromApp = setValue;
      return (
        <NumberField
          aria-label="Load"
          value={value}
          onBlur={onBlur}
          onValueChange={(next) => {
            onValueChange(next);
            // An app that wants at least ten.
            setValue(next === null ? null : Math.max(10, next));
          }}
        />
      );
    }
    const screen = await renderIn(design, <Page />);
    const input = screen.getByRole('textbox');
    await userEvent.fill(input, '1');
    await settle();
    await expect.element(input).toHaveValue('1');
    await userEvent.keyboard('2');
    await expect.element(input).toHaveValue('12');
    await settle();
    setFromApp(77);
    await expect.element(input).toHaveValue('77');
    await expect.element(input).toHaveFocus();
    await userEvent.fill(input, '15');
    await settle();
    setFromApp(null);
    await expect.element(input).toHaveValue('');
    expect(onBlur).not.toHaveBeenCalled();
    onValueChange.mockClear();
    await pressTab();
    await settle();
    await expect.element(input).toHaveValue('');
    expect(onBlur).toHaveBeenCalledOnce();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('tells every change while it is mixed, also to the number that the app already has', async () => {
    const onValueChange = vi.fn();
    function Page(): React.ReactElement {
      const [berths, setBerths] = React.useState([5, 8]);
      return (
        <>
          <NumberField
            aria-label="Berths"
            value={berths[0]}
            mixed={berths[0] !== berths[1]}
            onValueChange={(next) => {
              onValueChange(next);
              setBerths([next ?? 0, next ?? 0]);
            }}
          />
          <NumberField aria-label="Stubborn" value={0} mixed onValueChange={onValueChange} />
        </>
      );
    }
    const screen = await renderIn(design, <Page />);
    const input = screen.getByRole('textbox', { name: 'Berths' });
    await input.click();
    await userEvent.keyboard('5');
    await pressTab();
    await expect.element(input).toHaveValue('5');
    expect(onValueChange.mock.calls).toEqual([[5]]);
    await screen.getByRole('textbox', { name: 'Stubborn' }).click();
    await userEvent.keyboard('{ArrowUp}');
    expect(onValueChange.mock.calls).toEqual([[5], [0]]);
  });

  test('shows the number that Enter sends: the first Enter cuts it to its range', async () => {
    const sent: unknown[] = [];
    const onValueCommitted = vi.fn();
    const screen = await renderIn(
      design,
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent.push(new FormData(event.currentTarget).get('a'));
        }}
      >
        <NumberField aria-label="A" name="a" min={10} max={50} onValueCommitted={onValueCommitted} />
        <button type="submit">Send</button>
      </form>,
    );
    const input = screen.getByRole('textbox');
    await input.click();
    await userEvent.keyboard('5{Enter}');
    await expect.element(input).toHaveValue('10');
    await expect.element(input).toHaveFocus();
    expect(sent).toEqual([]);
    expect(onValueCommitted.mock.calls).toEqual([[10]]);
    await userEvent.keyboard('{Enter}');
    expect(sent).toEqual(['10']);
    // A number that is right goes at once.
    await userEvent.fill(input, '20');
    await userEvent.keyboard('{Enter}');
    expect(sent).toEqual(['10', '20']);
  });

  test('steps a percentage by one percent, and the form takes the values between', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <NumberField aria-label="Full" format={{ style: 'percent' }} min={0} max={1} defaultValue={0.25} />
        <button type="submit">Send</button>
      </form>,
    );
    const input = screen.getByRole('textbox');
    await input.click();
    await userEvent.keyboard('{ArrowUp}');
    await expect.element(input).toHaveValue('26%');
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    await expect.element(input).toHaveValue('36%');
    await screen.getByText('Send').click();
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});
