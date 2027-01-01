import { Heatmap, type HeatmapProps } from '@helico-tech/ui/chart';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { cutWords } from '../support/fit';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const values = [
  [0, 30, 60],
  [null, 59, 5],
];
function Week({ width = 400, ...props }: Partial<HeatmapProps> & { width?: number }): React.ReactElement {
  return (
    <div style={{ width }}>
      <Heatmap
        label="Passengers"
        title="Hour"
        columns={['08', '09', '10']}
        rows={['Mon', 'Tue']}
        values={values}
        {...props}
      />
    </div>
  );
}
const steps = (): (string | undefined)[] => slots('heatmap-cell').map(({ dataset }) => dataset['step']);

describe.each(designs)('Heatmap in $id', (design) => {
  test('a value has a step, and no value is not the lowest one', async () => {
    const choose = vi.fn();
    await renderIn(design, <Week selected={{ row: 1, column: 2 }} onSelect={choose} />);
    const cells = slots('heatmap-cell');
    expect(steps()).toEqual(['1', '4', '6', undefined, '6', '1']);
    expect(cells.map(({ dataset }) => dataset['empty'])).toEqual([
      undefined,
      undefined,
      undefined,
      '',
      undefined,
      undefined,
    ]);
    expect(cells.map(({ dataset }) => dataset['selected']).indexOf('')).toBe(5);
    await pressTab();
    await pressTab();
    expect(document.activeElement).toBe(slot('chart-plot'));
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
    await userEvent.keyboard('{Escape}');
    expect(slots('heatmap-cursor')).toHaveLength(0);
  });

  test('the pointer reads and chooses the cell under it, also from right to left', async () => {
    const choose = vi.fn();
    const screen = await renderIn(design, <Week onSelect={choose} />);
    const at = async (index: number): Promise<void> => {
      const [plot, cell] = [slot('chart-plot'), slots('heatmap-cell')[index]!].map((part) =>
        part.getBoundingClientRect(),
      );
      const position = { x: cell!.left - plot!.left + 8, y: cell!.top - plot!.top + 8 };
      await userEvent.click(slot('chart-plot'), { position });
    };
    await at(2);
    expect(slot('chart-tooltip').textContent).toBe('10Mon60');
    expect(choose).toHaveBeenLastCalledWith({ row: 0, column: 2 });
    await commands.movePointerAway();
    expect(slots('heatmap-cursor')).toHaveLength(0);
    await screen.unmount();

    await renderIn(design, <Week onSelect={choose} />, { direction: 'rtl' });
    const [first, second] = slots('heatmap-cell').map((cell) => cell.getBoundingClientRect().left);
    expect(first).toBeGreaterThan(second!);
    await at(4);
    expect(choose).toHaveBeenLastCalledWith({ row: 1, column: 1 });
    await commands.movePointerAway();
    slot('chart-plot').focus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowDown}{Enter}');
    expect(choose).toHaveBeenLastCalledWith({ row: 0, column: 1 });
  });

  test('the cell that is chosen is said, and not the others of its column', async () => {
    await renderIn(design, <Week selected={{ row: 1, column: 1 }} />);
    const spoken = (): string | null | undefined =>
      document.querySelector('[data-slot="chart"] [aria-live]')?.textContent;
    slot('chart-plot').focus();
    await userEvent.keyboard('{Home}{ArrowRight}');
    await vi.waitFor(() => expect(spoken()).toBe('09: Mon 30, Tue 59'));
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(spoken()).toBe('09: Mon 30'));
    await userEvent.keyboard('{ArrowDown}');
    await vi.waitFor(() => expect(spoken()).toBe('09, selected: Tue 59'));
    expect(slot('chart-tooltip-title').textContent).toBe('09 (selected)');
  });

  test('two ways from a middle, and the ends that the app gives', async () => {
    const screen = await renderAgainIn(design, <Week scale="diverging" middle={30} />);
    expect(steps()).toEqual(['1', '4', '7', undefined, '7', '1']);
    expect(slots('heatmap-scale-step').map(({ dataset }) => dataset['step'])).toHaveLength(7);
    expect(slot('heatmap-scale').textContent).toBe('060');
    expect(slots('heatmap-cell')[0]!.dataset['scale']).toBe('diverging');
    await screen.rerender(<Week min={0} max={600} format={{ minimumFractionDigits: 1 }} />);
    expect(steps()).toEqual(['1', '1', '1', undefined, '1', '1']);
    expect(slot('heatmap-scale').textContent).toBe('0.0600.0');
    expect(slots('heatmap-scale-step')).toHaveLength(6);
  });

  test('values beyond the columns do not set the colour scale', async () => {
    const screen = await renderAgainIn(design, <Week columns={['08', '09']} rows={['Mon']} values={[[1, 5, 1000]]} />);
    expect(steps()).toEqual(['1', '6']);
    expect(slots('heatmap-scale-label').map((label) => label.textContent)).toEqual(['1', '5']);
    await screen.rerender(<Week columns={['08', '09']} rows={['Mon']} values={[[null, null, 1000]]} />);
    await expect.element(screen.getByText('No data')).toBeVisible();
  });

  test('without one value it says so, and does not draw empty cells', async () => {
    const screen = await renderAgainIn(design, <Week values={[[null, null], [Number.NaN]]} />);
    await expect.element(screen.getByText('No data')).toBeVisible();
    expect(slots('heatmap-cell')).toHaveLength(0);
    expect(slots('heatmap-scale')).toHaveLength(0);
    await screen.rerender(<Week values={[]} min={0} max={9} />);
    expect(slot('heatmap-scale').textContent).toBe('09');
    await screen.rerender(<Week rows={[]} />);
    await expect.element(screen.getByText('No data')).toBeVisible();
    const retry = vi.fn();
    await screen.rerender(<Week status="error" onRetry={retry} />);
    await screen.getByRole('button', { name: 'Try again' }).click();
    expect(retry).toHaveBeenCalledOnce();
  });

  test('new data with fewer rows or columns does not leave the frame outside', async () => {
    const screen = await renderAgainIn(design, <Week />);
    slot('chart-plot').focus();
    await userEvent.keyboard('{End}{ArrowUp}');
    expect(slots('heatmap-cursor')).toHaveLength(1);
    await screen.rerender(<Week rows={['Mon']} />);
    expect(slots('heatmap-cursor')).toHaveLength(0);
    await userEvent.keyboard('{Home}{End}{ArrowUp}');
    await screen.rerender(<Week columns={['08']} />);
    expect(slots('heatmap-cursor')).toHaveLength(0);
  });

  test('numbers show only where a cell has room for them', async () => {
    const shown = (): number => slots('heatmap-value').filter((value) => value.checkVisibility()).length;
    const screen = await renderAgainIn(design, <Week showValues />);
    expect(shown()).toBe(5);
    expect(slots('heatmap-value')[2]!.textContent).toBe('60');
    await screen.rerender(<Week showValues width={90} />);
    await expect.poll(shown).toBe(0);
    await screen.rerender(<Week />);
    expect(slots('heatmap-value')).toHaveLength(0);
  });

  test('on a phone nothing stands out, with long words and many columns', async () => {
    await renderIn(
      design,
      <Week
        showValues
        width={320}
        label="Fahrgäste"
        columns={Array.from({ length: 24 }, (_, hour) => `${hour} Uhr`)}
        rows={['Montag', 'Donnerstag']}
        values={[0, 1].map((row) => Array.from({ length: 24 }, (_, hour) => hour * 1_000_000 + row))}
        description="Fahrgastbeförderungskapazitätsauslastungen"
      />,
      { locale: 'de-DE' },
    );
    expect(cutWords(slot('chart').parentElement!)).toEqual([]);
  });

  test('the table has all of it, and every other prop arrives', async () => {
    const [ref, change] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <Week
        ref={ref}
        id="week"
        height={300}
        legend="none"
        description="Without Sundays"
        actions={<button type="button">Save</button>}
        format={{ style: 'unit', unit: 'percent' }}
        onViewChange={change}
      />,
    );
    expect(ref).toHaveBeenCalledWith(slot('chart'));
    expect(slot('chart').id).toBe('week');
    expect(slot('chart-body').offsetHeight).toBeCloseTo(300, -1);
    expect(slots('heatmap-scale')).toHaveLength(0);
    expect(slot('chart-description').textContent).toBe('Without Sundays');
    await expect.element(screen.getByRole('button', { name: 'Save' })).toBeVisible();
    await screen.getByRole('button', { name: 'View as table' }).click();
    expect(change).toHaveBeenCalledExactlyOnceWith('table');
    expect(slots('table-row').at(-1)!.textContent).toMatch(/10.*60%.*5%/);
  });
});
