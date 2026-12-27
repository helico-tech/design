import { Sparkline, Stat, StatGroup } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { cutWords } from '../support/fit';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const euros: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' };
const box = (name: string): DOMRect => slot(name).getBoundingClientRect();
/** What people see of a value, and not what they only hear. */
const seen = (): string =>
  [...slot('stat-value').children]
    .filter((child) => child.checkVisibility() && child.getBoundingClientRect().width > 1)
    .map(({ textContent }) => textContent)
    .join('');

describe.each(designs)('Stat in $id', (design) => {
  test('up is not always good, and the change is said with what it is against', async () => {
    await renderIn(
      design,
      <StatGroup label="Week">
        <Stat label="Bookings" value={1200} change={0.12} better="up" period="last week" />
        <Stat label="Late" value={3} change={0.5} better="down" period="last week" />
        <Stat label="Ships" value={null} change={-0.1} />
        <Stat label="Same" value={1} change={0} better="up" />
        <Stat label="Unknown" value={1} change={null} />
        <Stat label="Broken" value={1} change={Number.NaN} />
      </StatGroup>,
    );
    expect(slots('stat-change').map(({ dataset }) => [dataset['tone'], dataset['direction']])).toEqual([
      ['success', 'up'],
      ['danger', 'up'],
      ['neutral', 'down'],
      ['neutral', 'flat'],
    ]);
    // Which way it went is no matter of colour.
    expect(
      slots('stat-change-icon').map((icon) => icon.querySelector('[data-icon]')?.getAttribute('data-icon')),
    ).toEqual(['trendUp', 'trendUp', 'trendDown']);
    expect(slots('stat-change')[0]!.querySelector('[data-visually-hidden]')!.textContent).toBe(
      '+12% against last week',
    );
    expect(slots('stat-value')[2]!.textContent).toContain('No value');
  });

  test('a change that is written as 0 goes neither up nor down', async () => {
    await renderIn(
      design,
      <StatGroup label="Tonight">
        <Stat label="Errors" value={12} change={0.0004} better="down" />
        <Stat label="Lost" value={12} change={-0.0004} better="up" />
        <Stat label="Late" value={12} change={-0.0006} better="down" />
      </StatGroup>,
      { locale: 'en-GB' },
    );
    expect(slots('stat-change').map(({ dataset }) => [dataset['tone'], dataset['direction']])).toEqual([
      ['neutral', 'flat'],
      ['neutral', 'flat'],
      ['success', 'down'],
    ]);
  });

  test('the whole tile is a button, and the explanation in it another one', async () => {
    const press = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 200 }}>
        <Stat label="Bookings" value={1200} change={0.1} info="Counted at noon." selected onClick={press} />
      </div>,
    );
    const button = screen.getByRole('button', { name: 'Bookings', exact: true });
    expect(button.element().getAttribute('aria-pressed')).toBe('true');
    expect(slot('stat').hasAttribute('aria-current')).toBe(false);
    const { width, height } = box('stat');
    await userEvent.click(slot('stat'), { position: { x: width - 4, y: height - 4 } });
    expect(press).toHaveBeenCalledOnce();
    // The number is the largest part of the tile, so that is what people press.
    const number = slots('formatted-number')[0]!.getBoundingClientRect();
    const target = document.elementFromPoint(number.left + number.width / 2, number.top + number.height / 2);
    expect(target).toBe(button.element());
    await userEvent.click(slot('info-tip'));
    expect(press).toHaveBeenCalledOnce();
    await expect.element(screen.getByText('Counted at noon.')).toBeVisible();
  });

  test('the keyboard presses it, and hears whether it is on', async () => {
    function Tiles(): React.ReactElement {
      const [shown, setShown] = React.useState('late');
      return (
        <StatGroup label="Week">
          <Stat label="Bookings" value={1} selected={shown === 'bookings'} onClick={() => setShown('bookings')} />
          <Stat label="Late" value={2} selected={shown === 'late'} onClick={() => setShown('late')} />
        </StatGroup>
      );
    }
    await renderIn(design, <Tiles />);
    const pressed = (): (string | null)[] => slots('stat-press').map((button) => button.getAttribute('aria-pressed'));
    expect(pressed()).toEqual(['false', 'true']);
    await pressTab();
    expect(document.activeElement).toBe(slots('stat-press')[0]);
    await userEvent.keyboard('{Enter}');
    expect(pressed()).toEqual(['true', 'false']);
    expect(slots('stat').map(({ dataset }) => dataset['selected'])).toEqual(['', undefined]);
    expect(document.activeElement).toBe(slots('stat-press')[0]);
  });

  test('a tile that only opens something is no switch, and one that nobody can press says that it is the one', async () => {
    await renderIn(
      design,
      <>
        <Stat label="Bookings" value={1} onClick={() => undefined} />
        <Stat label="Late" value={1} selected />
      </>,
    );
    expect(slot('stat-press').hasAttribute('aria-pressed')).toBe(false);
    expect(slots('stat').map((one) => one.getAttribute('aria-current'))).toEqual([null, 'true']);
  });

  test('a number without room is shorter, and people still hear all of it', async () => {
    const tile = (width: number, value = 1_234_567.89): React.ReactElement => (
      <div style={{ width, font: '400 24px "Inter Variable"' }}>
        <Stat label="Umsatz" value={value} format={euros} />
      </div>
    );
    const screen = await renderAgainIn(design, tile(400), { locale: 'de-DE' });
    expect(seen()).toBe('1.234.567,89\u00A0€');
    await screen.rerender(tile(120));
    expect(seen()).toBe('1,23\u00A0Mio.\u00A0€');
    expect(slots('formatted-number')[0]!.textContent).toBe('1.234.567,89\u00A0€');
    expect(slots('formatted-number')[0]!.closest('[aria-hidden]')).toBeNull();
    expect(slots('formatted-number')[1]!.closest('[aria-hidden]')).not.toBeNull();
    // Another number may have room, and so may another width.
    await screen.rerender(tile(120, 12));
    expect(seen()).toBe('12,00\u00A0€');
    await screen.rerender(tile(120));
    slot('stat').parentElement!.style.width = '400px';
    await expect.poll(seen).toBe('1.234.567,89\u00A0€');
    slot('stat').parentElement!.style.width = '120px';
    await expect.poll(seen).toBe('1,23\u00A0Mio.\u00A0€');
  });

  test('every way to write a number can also be short', async () => {
    await renderIn(
      design,
      <div style={{ width: 20, fontSize: 24 }}>
        {[
          { ...euros, minimumFractionDigits: 2, maximumFractionDigits: 2, roundingIncrement: 5 as const },
          { minimumSignificantDigits: 9 },
          { style: 'percent' as const, minimumFractionDigits: 1 },
          { notation: 'compact' as const },
        ].map((format) => (
          <Stat key={JSON.stringify(format)} label="Fares" value={123_456_789.05} format={format} />
        ))}
      </div>,
    );
    expect(slots('stat-value').map(({ dataset }) => dataset['short'])).toEqual(['', '', '', '']);
  });

  test('keeps its size while it loads, and shows nothing of the old values', async () => {
    const tile = (loading: boolean): React.ReactElement => (
      <div style={{ width: 200 }}>
        <Stat
          label="Bookings"
          value={1200}
          change={0.1}
          period="last week"
          loading={loading}
          trend={<Sparkline label={null} points={[1, 2]} style={{ height: 20 }} />}
        />
      </div>
    );
    const screen = await renderAgainIn(design, tile(true));
    const { height } = box('stat');
    expect(slot('stat').getAttribute('aria-busy')).toBe('true');
    expect(slot('stat').textContent).toBe('Bookings');
    expect(slot('sparkline').checkVisibility({ visibilityProperty: true })).toBe(false);
    await screen.rerender(tile(false));
    expect(slot('stat').hasAttribute('aria-busy')).toBe(false);
    expect(slot('stat').textContent).toContain('1,200');
    expect(box('stat').height).toBeCloseTo(height, 0);
    expect(slot('sparkline').checkVisibility({ visibilityProperty: true })).toBe(true);
  });

  test('the numbers of a group stand on one line, also when a label takes two', async () => {
    await renderIn(
      design,
      <div style={{ width: 480 }}>
        <StatGroup label="Week" id="week">
          <Stat label="Late" value={3} />
          <Stat label="Crossings that left more than ten minutes late" value={31} change={0.1} />
          <Stat label="Ships" value="4 min 12 s" />
          <Stat label="Below" value={1} />
        </StatGroup>
      </div>,
    );
    const [first, second, third, below] = slots('stat-value').map((value) => value.getBoundingClientRect().top);
    expect(slots('stat-label')[1]!.getBoundingClientRect().height).toBeGreaterThan(
      slots('formatted-number')[0]!.getBoundingClientRect().height,
    );
    expect(second).toBeCloseTo(first!, 0);
    expect(third).toBeCloseTo(first!, 0);
    expect(below).toBeGreaterThan(first! + 20);
    expect(slot('stat-group').id).toBe('week');
    expect(slot('stat-group').getAttribute('aria-label')).toBe('Week');
  });

  test('long words go on below, on a phone and in a small tile', async () => {
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <StatGroup label="Woche">
          {(['sm', 'md', 'lg'] as const).map((size) => (
            <Stat
              key={size}
              size={size}
              label="Fahrplanübertragungsfehlerquote"
              value="4 Stunden 12 Minuten"
              change={12.4}
              period="Vorjahresvergleichszeitraum"
              info="Gezählt, wenn das Schiff ablegt."
              onClick={() => undefined}
            />
          ))}
        </StatGroup>
        <div style={{ width: 120 }}>
          <Stat label="Fahrplanübertragungsfehler" value={123_456_789_012} period="Vorjahr" change={1} />
        </div>
      </div>,
      { locale: 'de-DE' },
    );
    expect(cutWords(slots('stat-group')[0]!.parentElement!)).toEqual([]);
    const [press, tip] = [slots('stat-press')[0]!, slots('info-tip')[0]!].map((part) => part.getBoundingClientRect());
    expect(tip!.left).toBeGreaterThanOrEqual(press!.right);
  });

  test('from right to left it begins at the right', async () => {
    await renderIn(
      design,
      <div style={{ width: 200 }}>
        <Stat label="Bookings" value="4 min 12 s" change={0.2} info="Counted at noon." />
      </div>,
      { direction: 'rtl' },
    );
    expect(box('info-tip').right).toBeLessThan(slot('stat-label').firstElementChild!.getBoundingClientRect().left);
    expect(box('stat-change-icon').left).toBeGreaterThan(box('stat-change').left + 50);
    // A number is still read from left to right: "+20%" and not "20%+", and the 4 stands before the minutes.
    const letter = (node: Node, index: number): number => {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      return range.getBoundingClientRect().left;
    };
    const change = slot('stat-change').lastElementChild!.firstChild!;
    expect(change.textContent).toBe('+20%');
    expect(letter(change, 0)).toBeLessThan(letter(change, 1));
    const value = slot('stat-value').firstElementChild!;
    expect(letter(value.firstChild!, 0)).toBeLessThan(letter(value.firstChild!, 2));
    expect(value.getBoundingClientRect().right).toBeCloseTo(box('stat-value').right, 0);
  });

  test('every other prop arrives', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <>
        <Stat
          ref={ref}
          id="wait"
          aria-describedby="help"
          aria-label="Waiting time today"
          label="Waiting time"
          value={<b>4 min</b>}
          change={-90}
          changeFormat={{ style: 'unit', unit: 'celsius' }}
          size="lg"
        />
        <p id="help">Without freight.</p>
        <Stat label="Nothing yet" value={undefined} />
      </>,
      { locale: 'en-GB' },
    );
    const [root, unknown] = slots('stat');
    expect(ref).toHaveBeenCalledWith(root);
    expect([root!.id, root!.dataset['size'], root!.getAttribute('aria-label')]).toEqual([
      'wait',
      'lg',
      'Waiting time today',
    ]);
    expect(root!.getAttribute('aria-describedby')).toBe('help');
    expect(slots('stat-value')[0]!.innerHTML).toBe('<b>4 min</b>');
    expect(slot('stat-change').textContent).toBe('-90°C');
    expect(unknown!.textContent).toContain('No value');
    // Room for nothing: no line for a change that nobody gave.
    expect(slots('stat-trend')).toHaveLength(0);
  });
});
