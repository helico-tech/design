import { FunnelChart } from '@helico-tech/ui/chart';
import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

describe.each(designs)('FunnelChart in $id', (design) => {
  test('says how many go on, also from a step that nobody reached', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 400 }}>
        <FunnelChart
          label="Tickets"
          title="Step"
          valueLabel="People"
          steps={[
            { id: 'a', label: 'Search', value: 200 },
            { id: 'b', label: 'Choose', value: 50 },
            { id: 'c', label: 'Pay', value: 0 },
            { id: 'd', label: 'Board', value: 0 },
          ]}
        />
      </div>,
    );
    const [first, second] = slots('funnel-chart-bar').map((bar) => bar.getBoundingClientRect().width);
    expect(second! / first!).toBeCloseTo(0.25, 1);
    expect(slots('funnel-chart-loss').map((words) => words.textContent)).toEqual([
      '25% of the step before',
      '0% of the step before',
      '',
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'View as table' }));
    expect(slots('table-row').at(-1)!.textContent).toMatch(/Board.*0.*No value.*0%/);
  });
});
