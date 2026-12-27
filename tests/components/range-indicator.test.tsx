import { RangeIndicator } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import type * as React from 'react';
import { designs } from '../support/designs';
import { cutWords } from '../support/fit';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

const names = (): (string | null)[] => slots('range-indicator').map((one) => one.getAttribute('aria-label'));
/** Where a part of the line begins and ends, from 0 to 1 and from the left. */
const placeOf = (name: string): [start: number, end: number] => {
  const track = slot('range-indicator-track').getBoundingClientRect();
  const { left, right } = slot(name).getBoundingClientRect();
  return [(left - track.left) / track.width, (right - track.left) / track.width];
};

describe.each(designs)('RangeIndicator in $id', (design) => {
  test('says the value, what is wrong with it and what is normal', async () => {
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <RangeIndicator label="Heart rate" value={104} min={30} max={150} low={60} high={90} />
        <RangeIndicator aria-label="Oil" value={50} min={0} max={100} low={60} />
        <RangeIndicator aria-label="Air" value={null} min={0} max={100} />
        <RangeIndicator aria-label="Fuel" value={200} min={0} max={100} high={90} flag="critical" />
        <RangeIndicator aria-label="Water" value={95} min={0} max={100} high={95} target={80} />
        <RangeIndicator aria-label="Known" value={95} min={0} max={100} high={90} flag="none" />
      </div>,
    );
    expect(names()).toEqual([
      'Heart rate: 104, High, normal from 60 to 90',
      // One limit. The end of the line is none.
      'Oil: 50, Low, normal from 60',
      'Air: No value',
      'Fuel: 200, Critical, normal up to 90',
      'Water: 95, normal up to 95, target 80',
      'Known: 95, normal up to 90',
    ]);
    expect(slots('range-indicator').map(({ dataset }) => dataset['flag'])).toEqual([
      'high',
      'low',
      'none',
      'critical',
      'none',
      'none',
    ]);
    // Never only a colour.
    expect(slots('range-indicator-flag').map(({ textContent }) => textContent)).toEqual(['High', 'Low', 'Critical']);
    expect(slots('range-indicator-mark')).toHaveLength(5);
    expect(slots('range-indicator')[2]!.dataset['empty']).toBe('');
  });

  test('everything stands at its place on the line, and mirrored from right to left', async () => {
    const indicator = (
      <div style={{ width: 240 }}>
        <RangeIndicator label="Heart rate" value={120} min={30} max={150} low={60} high={90} target={54} />
      </div>
    );
    const screen = await renderIn(design, indicator);
    const [start, end] = placeOf('range-indicator-band');
    expect(start).toBeCloseTo(0.25, 1);
    expect(end).toBeCloseTo(0.5, 1);
    expect(placeOf('range-indicator-mark')[0]).toBeCloseTo(0.75, 0);
    expect(placeOf('range-indicator-target')[0]).toBeCloseTo(0.2, 0);
    await screen.unmount();
    await renderIn(design, indicator, { direction: 'rtl' });
    expect(placeOf('range-indicator-band')[0]).toBeCloseTo(0.5, 1);
    expect(placeOf('range-indicator-band')[1]).toBeCloseTo(0.75, 1);
    expect(placeOf('range-indicator-mark')[1]).toBeCloseTo(0.25, 0);
  });

  test('outside its ends the mark stays on the line, and a new value moves it', async () => {
    const part = (): string => slot('range-indicator-track').style.getPropertyValue('--ui-part');
    const indicator = (value: number | null): React.ReactElement => (
      <RangeIndicator aria-label="Oil" value={value} min={0} max={100} />
    );
    const screen = await renderAgainIn(design, indicator(250));
    expect(part()).toBe('1');
    expect(names()).toEqual(['Oil: 250']);
    await screen.rerender(indicator(-5));
    expect(part()).toBe('0');
    await screen.rerender(indicator(25));
    expect(part()).toBe('0.25');
    await screen.rerender(indicator(Number.NaN));
    expect(part()).toBe('');
    expect(slots('range-indicator-mark')).toHaveLength(0);
    expect(slots('range-indicator-band')).toHaveLength(0);
    expect(names()).toEqual(['Oil: No value']);
  });

  test('long words go on below, on a phone and in a cell', async () => {
    await renderIn(
      design,
      <div style={{ width: 160 }}>
        <RangeIndicator
          label="Fahrplanübertragungsfehlerquote heute"
          value={1_234_567.5}
          min={0}
          max={2_000_000}
          high={90}
        />
      </div>,
      { locale: 'de-DE', strings: { rangeHigh: 'Überschreitung' } },
    );
    expect(cutWords(slot('range-indicator').parentElement!)).toEqual([]);
    expect(slot('range-indicator-track').getBoundingClientRect().width).toBeGreaterThan(40);
    expect(slot('range-indicator-value').textContent).toBe('1.234.567,5');
  });

  test('every other prop arrives', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <RangeIndicator
        ref={ref}
        id="late"
        aria-describedby="help"
        label="On time"
        value={0.912}
        min={0.5}
        max={1}
        low={0.8}
        target={0.95}
        format={{ style: 'percent', minimumFractionDigits: 1 }}
        showValue={false}
        size="sm"
      />,
      { locale: 'en-GB' },
    );
    const root = slot('range-indicator');
    expect(ref).toHaveBeenCalledWith(root);
    expect([root.id, root.dataset['size'], root.getAttribute('aria-describedby')]).toEqual(['late', 'sm', 'help']);
    expect(slot('range-indicator-label').textContent).toBe('On time');
    expect(slots('range-indicator-value')).toHaveLength(0);
    expect(names()).toEqual(['On time: 91.2%, normal from 80.0%, target 95.0%']);
  });
});
