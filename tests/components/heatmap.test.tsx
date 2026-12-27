import { Heatmap } from '@helico-tech/ui/chart';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('Heatmap in $id', (design) => {
  test('a value has a step, and no value is not the lowest one', async () => {
    const choose = vi.fn();
    await renderIn(
      design,
      <div style={{ width: 400 }}>
        <Heatmap
          label="Passengers"
          title="Hour"
          columns={['08', '09', '10']}
          rows={['Mon', 'Tue']}
          values={[
            [0, 30, 60],
            [null, 59, 5],
          ]}
          selected={{ row: 1, column: 2 }}
          onSelect={choose}
        />
      </div>,
    );
    const cells = slots('heatmap-cell');
    expect(cells.map(({ dataset }) => dataset['step'])).toEqual(['1', '4', '6', undefined, '6', '1']);
    expect(cells.map(({ dataset }) => dataset['empty'])).toEqual([
      undefined,
      undefined,
      undefined,
      '',
      undefined,
      undefined,
    ]);
    expect(cells[5]!.dataset['selected']).toBe('');
    slot('chart-plot').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(slots('chart-tooltip-row')).toHaveLength(2);
    expect(slots('chart-key')).toHaveLength(0);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(slot('chart-tooltip').textContent).toBe('09Tue59');
    const [cursor, cell] = [slot('heatmap-cursor'), cells[4]!].map((element) => element.getBoundingClientRect());
    expect(cursor!.left).toBeCloseTo(cell!.left, 0);
    expect(cursor!.top).toBeCloseTo(cell!.top, 0);
    await userEvent.keyboard('{Enter}');
    expect(choose).toHaveBeenCalledExactlyOnceWith({ row: 1, column: 1 });
  });
});
