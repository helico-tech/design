import { Meter, Table } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs, packagedDesigns } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('Meter in $id', (design) => {
  test('people see and hear the same amount, in the language of the page', async () => {
    const screen = await renderIn(design, <Meter label="Load" value={1512} max={2640} showValue="total" />, {
      locale: 'nl-NL',
      strings: { ofTotal: '{value} van {total}' },
    });
    const meter = screen.getByRole('meter', { name: 'Load' });
    await expect.element(meter).toHaveAttribute('aria-valuetext', '1.512 van 2.640');
    await expect.element(meter).toHaveAttribute('aria-valuenow', '1512');
    expect(slot('meter-value').textContent).toBe('1.512 van 2.640');
  });

  test('without a number the line takes the whole width', async () => {
    await renderIn(design, <Meter aria-label="Sending" value={40} showValue="none" style={{ inlineSize: 180 }} />);
    expect(slot('meter-track').getBoundingClientRect().width).toBeCloseTo(180, 0);
  });

  test('people see the label', async () => {
    await renderIn(design, <Meter label="Passengers" value={3} />);
    expect(getComputedStyle(slot('meter-label')).clipPath).toBe('none');
    expect(slot('meter-label').getBoundingClientRect().width).toBeGreaterThan(20);
  });

  test('the line is as long as the value, also outside the range', async () => {
    const screen = await renderAgainIn(design, <Meter aria-label="Load" value={300} max={640} />);
    const part = (): number => Number(getComputedStyle(slot('meter-track')).getPropertyValue('--ui-part'));
    const width = (): number => slot('meter-indicator').getBoundingClientRect().width / slot('meter-track').clientWidth;
    expect(part()).toBeCloseTo(300 / 640);
    // A design may round it to whole blocks.
    expect(Math.abs(width() - 300 / 640)).toBeLessThan(0.1);
    await screen.rerender(<Meter aria-label="Load" value={900} max={640} />);
    expect(part()).toBe(1);
    await screen.rerender(<Meter aria-label="Load" value={5} max={0} />);
    expect(part()).toBe(0);
  });

  test.each([
    [{ warning: 70, danger: 84 }, 60, 'neutral'],
    [{ warning: 70, danger: 84 }, 70, 'warning'],
    [{ warning: 70, danger: 84 }, 84, 'danger'],
    [{ warning: 12, danger: 8 }, 20, 'neutral'],
    [{ warning: 12, danger: 8 }, 10, 'warning'],
    [{ warning: 12, danger: 8 }, 12, 'warning'],
    [{ warning: 12, danger: 8 }, 8, 'danger'],
    [{ warning: 12, danger: 8 }, 6, 'danger'],
  ])('with %o the value %i is %s', async (limits, value, tone) => {
    await renderIn(design, <Meter aria-label="Load" value={value} limits={limits} />);
    expect(slot('meter').dataset['tone']).toBe(tone);
    // Never only a colour: a glyph for the eye and a word for the ear.
    expect(slot('meter').querySelectorAll('[data-slot="icon"]')).toHaveLength(tone === 'neutral' ? 0 : 1);
    const heard = slot('meter').getAttribute('aria-valuetext');
    expect(heard).toBe(`${value}%${{ neutral: '', warning: ', Warning', danger: ', Problem' }[tone]}`);
  });

  test('says its message, and never says full too early', async () => {
    await renderIn(
      design,
      <Meter label="Cars" value={639} max={640} limits={{ warning: 600 }} message="Almost full" />,
    );
    expect(slot('meter').getAttribute('aria-valuetext')).toBe('99%, Almost full');
    expect(slot('meter-message').textContent).toBe('Almost full');
  });

  test('every percentage is the one that it is', async () => {
    const all = Array.from({ length: 101 }, (_, value) => value);
    await renderIn(
      design,
      <>
        {all.map((value) => (
          <Meter key={value} aria-label="Load" value={value} />
        ))}
      </>,
    );
    // A computer makes 28.999999999999996 of 0.29 * 100.
    expect(slots('meter-value').map((value) => value.textContent)).toEqual(all.map((value) => `${value}%`));
  });

  test('counts from its own start, writes its unit, and can say it all without showing it', async () => {
    const screen = await renderAgainIn(
      design,
      <Meter
        label="Fuel"
        min={10}
        value={15}
        max={30}
        showValue="value"
        format={{ style: 'unit', unit: 'liter', minimumFractionDigits: 1 }}
      />,
      { locale: 'en-US' },
    );
    expect(slot('meter-value').textContent).toBe('15.0 L');
    expect(slot('meter').ariaValueText).toBe('15.0 L');
    expect([slot('meter').ariaValueMin, slot('meter').ariaValueMax]).toEqual(['10', '30']);
    expect(slot('meter-track').style.getPropertyValue('--ui-part')).toBe('0.25');
    await screen.rerender(<Meter label="Fuel" value={15} max={30} showValue="none" />);
    expect(slots('meter-value')).toHaveLength(0);
    expect(slot('meter').ariaValueText).toBe('50%');
    // The sign of the tone stays, or it would be only a colour.
    await screen.rerender(<Meter label="Fuel" value={15} max={30} showValue="none" tone="success" />);
    expect(slot('meter-value').querySelector('[data-icon="success"]')).not.toBeNull();
    expect(slot('meter').ariaValueText).toBe('50%, Success');
  });

  test('the tone of the app wins from the limits', async () => {
    await renderIn(design, <Meter aria-label="Load" value={90} limits={{ warning: 70, danger: 84 }} tone="neutral" />);
    expect(slot('meter').dataset['tone']).toBe('neutral');
    expect(slot('meter').ariaValueText).toBe('90%');
  });

  test('the value goes below a label whose words have no room beside it', async () => {
    const meter = (width: number): React.ReactElement => (
      <div style={{ width, font: '16px/20px "Inter Variable"' }}>
        <Meter label="Fahrzeugdeckauslastungsgrenze" value={1512} max={2640} showValue="total" message="Voll" />
      </div>
    );
    const screen = await renderAgainIn(design, meter(700));
    const box = (name: string): DOMRect => slot(name).getBoundingClientRect();
    expect(Math.abs(box('meter-label').bottom - box('meter-value').bottom)).toBeLessThan(6);
    const { height } = box('meter-label');
    await screen.rerender(meter(270));
    // One line still: no word is cut in two.
    expect(box('meter-label').height).toBe(height);
    expect(box('meter-value').top).toBeGreaterThanOrEqual(box('meter-label').bottom - 1);
    expect(box('meter-track').top).toBeGreaterThanOrEqual(box('meter-value').bottom - 1);
    expect(box('meter-message').top).toBeGreaterThanOrEqual(box('meter-track').bottom - 1);
    expect(box('meter-track').width).toBeCloseTo(270, 0);
  });

  test('without a label the value stands after the line', async () => {
    await renderIn(
      design,
      <div style={{ width: 200 }}>
        <Meter aria-label="Load" value={80} />
      </div>,
    );
    const [track, value] = [slot('meter-track'), slot('meter-value')].map((part) => part.getBoundingClientRect());
    expect(value!.left).toBeGreaterThanOrEqual(track!.right);
    expect(value!.right).toBeCloseTo(slot('meter').getBoundingClientRect().right, 0);
    expect(track!.width).toBeGreaterThan(100);
  });

  test.each(['percent', 'value', 'total'] as const)(
    'without a number it is empty and says so, as %s',
    async (shown) => {
      const screen = await renderAgainIn(
        design,
        <Meter label="Fuel" value={Number.NaN} limits={{ warning: 30, danger: 15 }} showValue={shown} />,
      );
      expect(slot('meter-value').textContent).toBe('–No value');
      expect(slot('meter').ariaValueText).toBe('No value');
      // Nothing is wrong: nobody knows.
      expect(slot('meter').dataset['tone']).toBe('neutral');
      expect(slot('meter-indicator').getBoundingClientRect().width).toBe(0);
      await screen.rerender(<Meter label="Fuel" value={5} max={Number.NaN} showValue="total" />);
      expect(slot('meter-value').textContent).toBe('5');
    },
  );

  test('in a table the lines begin and end below each other, and so do the numbers', async () => {
    const loads = [7, 96, 1204];
    await renderIn(
      design,
      <div style={{ width: 800 }}>
        <Table
          label="Load"
          rows={loads}
          getRowId={String}
          columns={[
            { id: 'name', header: 'Ship', cell: (load) => `Ship ${load}` },
            {
              id: 'load',
              header: 'Load',
              cell: (load) => <Meter aria-label="Load" value={load} max={1500} showValue="total" />,
            },
          ]}
        />
      </div>,
    );
    for (const [name, side] of [
      ['meter-track', 'left'],
      ['formatted-number', 'right'],
    ] as const) {
      const places = slots(name).map((part) => Math.round(part.getBoundingClientRect()[side]));
      expect(new Set(places).size, name).toBe(1);
    }
  });

  test('almost nothing shows, and almost full is not full', async () => {
    await renderIn(
      design,
      <div style={{ width: 160 }}>
        {[0, 0.2, 99.8, 100].map((value) => (
          <Meter key={value} aria-label="Load" value={value} />
        ))}
      </div>,
    );
    const free = slots('meter-indicator').map((line, place) => {
      const { width } = line.getBoundingClientRect();
      return [width, slots('meter-track')[place]!.getBoundingClientRect().width - width];
    });
    if (!packagedDesigns.includes(design)) return;
    expect(free[0]![0]).toBe(0);
    expect(free[1]![0]).toBeGreaterThanOrEqual(3);
    expect(free[2]![1]).toBeGreaterThanOrEqual(3);
  });
});
