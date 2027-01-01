import { FunnelChart, type FunnelChartProps } from '@helico-tech/ui/chart';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { cutWords } from '../support/fit';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

const steps = [
  { id: 'a', label: 'Search', value: 200, compare: 100 },
  { id: 'b', label: 'Choose', value: 50, compare: 60 },
  { id: 'c', label: 'Pay', value: 0, compare: null },
  { id: 'd', label: 'Board', value: 0 },
];
function Tickets({ width = 400, ...props }: Partial<FunnelChartProps> & { width?: number }): React.ReactElement {
  return (
    <div style={{ width }}>
      <FunnelChart label="Tickets" title="Step" valueLabel="People" steps={steps} {...props} />
    </div>
  );
}
const widths = (name: string): number[] => slots(name).map((bar) => bar.getBoundingClientRect().width);

describe.each(designs)('FunnelChart in $id', (design) => {
  test('says how many go on, also from a step that nobody reached', async () => {
    const screen = await renderIn(design, <Tickets />);
    const [first, second] = widths('funnel-chart-bar');
    expect(second! / first!).toBeCloseTo(0.25, 1);
    expect(slots('funnel-chart-loss').map((words) => words.textContent)).toEqual([
      '25% of the step before',
      '0% of the step before',
      '',
    ]);
    expect(slots('chart-legend')).toHaveLength(0);
    await userEvent.click(screen.getByRole('button', { name: 'View as table' }));
    expect(slots('table-row').at(-1)!.textContent).toMatch(/Board.*0.*No value.*0%/);
  });

  test('a second group lies below, on the same scale and with its name', async () => {
    await renderIn(design, <Tickets compareLabel="Last month" />);
    expect(slot('chart-legend').textContent).toBe('PeopleLast month');
    // One without the other says nothing, so these are only names.
    expect(slot('chart-legend').querySelectorAll('button')).toHaveLength(0);
    const [bars, compared] = [widths('funnel-chart-bar'), widths('funnel-chart-compare')];
    expect(compared).toHaveLength(2);
    expect(compared[0]! / bars[0]!).toBeCloseTo(0.5, 1);
    expect(slots('funnel-chart-compare')[0]!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      slots('funnel-chart-bar')[0]!.getBoundingClientRect().bottom - 1,
    );
  });

  test('the number of the longest bar has room, on a phone and with long words', async () => {
    const large = [
      { id: 'a', label: 'Verbindungssuche', value: 12_345_678 },
      { id: 'b', label: 'Platzreservierung', value: 12_345_677 },
      { id: 'c', label: 'Bezahlung', value: 1000 },
    ];
    const chart = <Tickets width={320} steps={large} format={{ style: 'currency', currency: 'EUR' }} />;
    const words = { funnelFromPrevious: '{share} der vorherigen Verarbeitungsstufe' };
    const screen = await renderIn(design, chart, { locale: 'de-DE', strings: words });
    // The names beside the plot are measured first, and then it is narrower.
    await expect.poll(() => cutWords(slot('chart-plot'))).toEqual([]);
    expect(slots('funnel-chart-loss')[1]!.textContent).toBe('0\u00A0%');
    expect(widths('funnel-chart-bar')[0]).toBeGreaterThan(40);
    expect(slots('funnel-chart-value')[0]!.getBoundingClientRect().right).toBeLessThanOrEqual(
      slot('chart-plot').getBoundingClientRect().right,
    );
    await screen.unmount();
    await renderIn(design, chart, { locale: 'de-DE', strings: words, direction: 'rtl' });
    await expect.poll(() => cutWords(slot('chart-plot'))).toEqual([]);
    const [plot, bar, number] = [
      slot('chart-plot'),
      slots('funnel-chart-bar')[1]!,
      slots('funnel-chart-value')[1]!,
    ].map((part) => part.getBoundingClientRect());
    expect(bar!.right).toBeCloseTo(plot!.right, 0);
    expect(number!.right).toBeLessThanOrEqual(bar!.left + 1);
    expect(number!.left).toBeGreaterThanOrEqual(plot!.left);
  });

  test('the keys and the pointer go through the steps, and choose one', async () => {
    const choose = vi.fn();
    await renderIn(design, <Tickets onSelect={choose} />);
    slot('chart-plot').focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(slot('chart-tooltip').textContent).toBe('ChoosePeople50Of the step before25%Of the first step25%');
    await userEvent.keyboard('{Enter}');
    expect(choose).toHaveBeenLastCalledWith('b');
    const [plot, bar] = [slot('chart-plot'), slots('funnel-chart-bar')[0]!].map((part) => part.getBoundingClientRect());
    await userEvent.click(slot('chart-plot'), { position: { x: 20, y: bar!.top - plot!.top + 4 } });
    expect(choose).toHaveBeenLastCalledWith('a');
  });

  test('a value that is no number takes only its own bar', async () => {
    const broken = [steps[0]!, { id: 'x', label: 'Broken', value: Number.NaN }, steps[1]!];
    const screen = await renderAgainIn(design, <Tickets steps={broken} />);
    expect(widths('funnel-chart-bar')[0]).toBeGreaterThan(100);
    expect(widths('funnel-chart-bar')[1]).toBeCloseTo(0, 0);
    expect(slots('funnel-chart-value')[1]!.textContent).toContain('No value');
    expect(slot('chart').textContent).not.toContain('NaN');
    await screen.rerender(<Tickets steps={[]} empty={<p>Nobody yet</p>} />);
    await expect.element(screen.getByText('Nobody yet')).toBeVisible();
  });

  test('every other prop arrives', async () => {
    const ref = vi.fn();
    await renderIn(design, <Tickets ref={ref} id="tickets" legend="bottom" height={180} status="loading" />);
    const chart = slot('chart');
    expect(ref).toHaveBeenCalledWith(chart);
    expect([chart.id, chart.dataset['legend'], chart.getAttribute('aria-busy')]).toEqual(['tickets', 'bottom', 'true']);
    expect(slot('chart-legend').textContent).toBe('People');
    expect(slot('chart-body').offsetHeight).toBeCloseTo(180, -1);
  });
});
