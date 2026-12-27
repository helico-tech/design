import { ChartFrame, type ChartFrameProps } from '@helico-tech/ui/chart';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { isShown, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const sold: Record<string, (number | null)[]> = { deck: [10, 20, null, 40, 50], cabin: [1, 2, 3, 4, 5] };
const series = [
  { id: 'deck', label: 'Deck' },
  { id: 'cabin', label: 'Cabin' },
];

function Chart(props: Partial<ChartFrameProps>): React.ReactElement {
  return (
    <div style={{ width: 400 }}>
      <ChartFrame
        label="Tickets"
        height={160}
        series={series}
        x={{ type: 'band', names: days }}
        y={{ type: 'number', min: 0, max: 60 }}
        readout={{
          count: days.length,
          title: 'Day',
          nameOf: (index) => days[index]!,
          valueOf: (id, index) => sold[id]?.[index],
        }}
        {...props}
      >
        {props.children ?? ((plot) => <div data-testid="marks">{plot.series.map(({ id }) => id).join(' ')}</div>)}
      </ChartFrame>
    </div>
  );
}

const plot = (): HTMLElement => slot('chart-plot');
const spoken = (): string => document.querySelector('[data-slot="chart"] [aria-live]')?.textContent ?? '';
const rows = (): string[] =>
  slots('chart-tooltip-row').map(
    (row) =>
      `${row.querySelector('[data-slot="chart-tooltip-label"]')?.textContent} ${row.querySelector('[data-slot="chart-tooltip-value"]')?.textContent}`,
  );

describe.each(designs)('ChartFrame in $id', (design) => {
  test('is as high before there is data as after', async () => {
    const screen = await renderAgainIn(
      design,
      <Chart status="loading" readout={{ count: 0, title: '', nameOf: String, valueOf: () => null }} />,
    );
    const height = slot('chart').offsetHeight;
    expect(slot('chart').getAttribute('aria-busy')).toBe('true');
    expect(slots('skeleton')).toHaveLength(1);
    await screen.rerender(<Chart />);
    expect(slot('chart').offsetHeight).toBe(height);
    expect(slot('chart-body').offsetHeight).toBe(160);
  });

  test('the arrow keys go through the places, and the values are said and shown', async () => {
    await renderIn(design, <Chart />);
    plot().focus();
    expect(slots('chart-tooltip')).toHaveLength(0);
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(rows()).toEqual(['Deck 20', 'Cabin 2']);
    await vi.waitFor(() => expect(spoken()).toBe('Tue: Deck 20, Cabin 2'));
    await userEvent.keyboard('{ArrowRight}');
    await vi.waitFor(() => expect(spoken()).toBe('Wed: Deck No value, Cabin 3'));
    // One series, and the others step back.
    await userEvent.keyboard('{End}{ArrowDown}');
    await vi.waitFor(() => expect(spoken()).toBe('Fri: Deck 50'));
    expect(slots('chart-tooltip-row').map((row) => row.dataset['dimmed'])).toEqual([undefined, '']);
    // Another window has the keyboard now, and the plot keeps its place for when people come back.
    plot().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(slots('chart-tooltip')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    expect(slots('chart-tooltip')).toHaveLength(0);
  });

  test('the pointer moves the line and the tooltip, and the marks are not drawn again', async () => {
    const draw = vi.fn(() => null);
    await renderIn(design, <Chart>{draw}</Chart>);
    // The font may come later, and then the labels are measured again.
    await settle();
    const before = draw.mock.calls.length;
    const { width } = plot().getBoundingClientRect();
    await userEvent.hover(plot(), { position: { x: width * 0.7, y: 40 } });
    expect(rows()).toEqual(['Deck 40', 'Cabin 4']);
    expect(slot('chart-crosshair').hidden).toBe(false);
    expect(slot('chart-crosshair').offsetWidth).toBeGreaterThan(width / 6);
    await userEvent.hover(plot(), { position: { x: width * 0.1, y: 40 } });
    expect(rows()).toEqual(['Deck 10', 'Cabin 1']);
    expect(draw.mock.calls).toHaveLength(before);
    const tooltip = slot('chart-tooltip').getBoundingClientRect();
    expect(tooltip.left).toBeGreaterThanOrEqual(0);
    expect(tooltip.right).toBeLessThanOrEqual(innerWidth);
  });

  test('a series that is hidden goes, and the others keep their colour', async () => {
    const tell = vi.fn();
    const screen = await renderIn(design, <Chart onHiddenSeriesChange={tell} />);
    const [deck, cabin] = slots('chart-legend-item');
    const color = cabin!.querySelector<HTMLElement>('[data-slot="chart-key"]')!.dataset['color'];
    await userEvent.click(deck!);
    expect(tell).toHaveBeenCalledExactlyOnceWith(['deck']);
    expect(deck!.getAttribute('aria-pressed')).toBe('false');
    await expect.element(screen.getByTestId('marks')).toHaveTextContent('cabin');
    expect(cabin!.querySelector<HTMLElement>('[data-slot="chart-key"]')!.dataset['color']).toBe(color);
    expect(color).toBe('orange');
  });

  test('has the same data as a table', async () => {
    const tell = vi.fn();
    const screen = await renderIn(design, <Chart onViewChange={tell} />);
    await screen.getByRole('button', { name: 'View as table' }).click();
    expect(tell).toHaveBeenCalledWith('table');
    expect(slots('chart-plot')).toHaveLength(0);
    const table = screen.getByRole('table', { name: 'Tickets' }).element();
    expect([...table.querySelectorAll('[role="columnheader"], thead th')].map((cell) => cell.textContent)).toEqual([
      'Day',
      'Deck',
      'Cabin',
    ]);
    expect(slots('table-row')[2]!.textContent).toContain('No value');
    // The button that people pressed is still there, with the focus.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'View as chart' }).element());
  });

  test('people choose a part with a drag, and with Shift and the arrows', async () => {
    const tell = vi.fn();
    await renderIn(design, <Chart onRangeChange={tell} range={[0, 1]} />);
    const { width } = plot().getBoundingClientRect();
    await userEvent.dragAndDrop(plot(), plot(), {
      sourcePosition: { x: width * 0.7, y: 20 },
      targetPosition: { x: width * 0.3, y: 20 },
    });
    expect(tell).toHaveBeenLastCalledWith([1, 3]);
    plot().focus();
    await userEvent.keyboard('{Home}{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
    await vi.waitFor(() => expect(spoken()).toBe('From Mon to Wed'));
    await userEvent.keyboard('{Enter}');
    expect(tell).toHaveBeenLastCalledWith([0, 2]);
    await userEvent.keyboard('{Escape}{Escape}');
    expect(tell).toHaveBeenLastCalledWith(null);
  });

  test('an error can be tried again, and nothing at all says so', async () => {
    const retry = vi.fn();
    const screen = await renderAgainIn(design, <Chart status="error" onRetry={retry} />);
    await screen.getByRole('button', { name: 'Try again' }).click();
    expect(retry).toHaveBeenCalledOnce();
    await screen.rerender(<Chart readout={{ count: 0, title: '', nameOf: String, valueOf: () => null }} />);
    expect(isShown(screen.getByText('No data'))).toBe(true);
  });
});

test('right to left goes the other way, also with the keys', async () => {
  const [design] = packagedDesigns;
  await renderIn(design!, <Chart />, { direction: 'rtl' });
  const labels = slots('chart-axis-label').filter((label) => days.includes(label.textContent));
  const [first, last] = [labels.at(0)!, labels.at(-1)!].map((label) => label.getBoundingClientRect().left);
  expect(Number(first) > Number(last)).toBe(labels[0]!.textContent === 'Mon');
  plot().focus();
  await userEvent.keyboard('{Home}{ArrowLeft}');
  expect(rows()[0]).toBe('Deck 20');
});

test('is one stop for the keyboard', async () => {
  const [design] = packagedDesigns;
  await renderIn(
    design!,
    <>
      <Chart legend="none" />
      <input aria-label="After" />
    </>,
  );
  await pressTab();
  await pressTab();
  expect(document.activeElement).toBe(plot());
  await userEvent.keyboard('{ArrowRight}');
  await pressTab();
  expect(document.activeElement?.getAttribute('aria-label')).toBe('After');
  expect(slots('chart-tooltip')).toHaveLength(0);
});
