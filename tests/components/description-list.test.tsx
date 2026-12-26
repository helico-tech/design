import { Button, DescriptionList } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('DescriptionList in $id', (design) => {
  test('0 is a value, nothing is a dash, and people hear what is struck', async () => {
    await renderIn(
      design,
      <DescriptionList
        items={[
          { label: 'Cars', value: 0 },
          { label: 'Notice', value: '' },
          { label: 'Departure', value: '17:40', struck: 'No longer valid' },
        ]}
      />,
    );
    expect(slots('description-list-value').map((value) => value.textContent)).toEqual([
      '0',
      '–No value',
      '17:40 No longer valid',
    ]);
  });

  test('a button in one row does not move its value away from the others', async () => {
    await renderIn(
      design,
      <DescriptionList
        items={[
          { label: 'Ship', value: 'Tij' },
          { label: 'Berth', value: '4', action: <Button size="sm">Change</Button> },
        ]}
      />,
    );
    const [ship, berth] = slots('description-list-value').map((value) => value.getBoundingClientRect().left);
    expect(berth).toBeCloseTo(ship!);
  });

  test('the words for screen readers do not make a page wider', async () => {
    await renderIn(
      design,
      <div style={{ overflowX: 'auto', width: 100 }}>
        <div style={{ marginInlineStart: 5000, width: 300 }}>
          <DescriptionList items={[{ label: 'Notice' }]} />
        </div>
      </div>,
    );
    expect(document.documentElement.scrollWidth).toBeLessThan(5000);
  });

  test.each(['rows', 'stacked', 'columns'] as const)('%s keep long words inside on a small phone', async (layout) => {
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <DescriptionList
          layout={layout}
          items={[
            {
              label: 'Fahrplanabweichungsbenachrichtigung',
              value: 'Fahrgastinformationsanlagensteuerung',
              action: <Button size="sm">Ändern</Button>,
            },
          ]}
        />
      </div>,
    );
    expect(slot('description-list').scrollWidth).toBeLessThanOrEqual(240);
  });
});
