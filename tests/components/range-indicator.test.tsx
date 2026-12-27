import { RangeIndicator } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

describe.each(designs)('RangeIndicator in $id', (design) => {
  test('says the value, what is wrong with it and what is normal', async () => {
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <RangeIndicator label="Heart rate" value={104} min={30} max={150} low={60} high={90} />
        <RangeIndicator aria-label="Oil" value={50} min={0} max={100} low={60} />
        <RangeIndicator aria-label="Air" value={null} min={0} max={100} />
        <RangeIndicator aria-label="Fuel" value={200} min={0} max={100} high={90} flag="critical" />
      </div>,
    );
    expect(slots('range-indicator').map((one) => one.getAttribute('aria-label'))).toEqual([
      'Heart rate: 104, High, normal from 60 to 90',
      'Oil: 50, Low, normal from 60 to 100',
      'Air: No value',
      'Fuel: 200, Critical, normal from 0 to 90',
    ]);
    expect(slots('range-indicator').map(({ dataset }) => dataset['flag'])).toEqual(['high', 'low', 'none', 'critical']);
    expect(slots('range-indicator-mark')).toHaveLength(3);
    const [track] = slots('range-indicator-track').map((one) => one.getBoundingClientRect());
    const [band] = slots('range-indicator-band').map((one) => one.getBoundingClientRect());
    expect((band!.left - track!.left) / track!.width).toBeCloseTo(0.25, 1);
    expect(band!.width / track!.width).toBeCloseTo(0.25, 1);
  });
});
