import { DesignProvider } from '@helico-tech/ui';
import {
  BarChart,
  ChartFrame,
  type ChartFrameProps,
  type ChartOptions,
  Histogram,
  PieChart,
  ScatterChart,
  TimeSeriesChart,
} from '@helico-tech/ui/chart';
import * as React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { cutWords } from '../support/fit';
import { isShown, pressTab, renderAgainIn, renderIn, settle, settleSize, slot, slots } from '../support/render';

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
    await settleSize();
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

const one = packagedDesigns[0]!;
const boxOf = (element: Element): DOMRect => element.getBoundingClientRect();
const hint = (): string => document.getElementById(plot().getAttribute('aria-describedby')!)!.textContent;

function expectInPlot(element: HTMLElement): void {
  const [own, around] = [boxOf(element), boxOf(plot())];
  expect(own.left).toBeGreaterThanOrEqual(around.left - 1);
  expect(own.right).toBeLessThanOrEqual(around.right + 1);
  expect(own.top).toBeGreaterThanOrEqual(around.top - 1);
  expect(own.bottom).toBeLessThanOrEqual(around.bottom + 1);
}

/** What a finger does. A test has no finger, and a browser sends these. */
function touch(type: 'cancel' | 'down' | 'leave' | 'move' | 'up', part: number): void {
  const { left, top, width } = boxOf(plot());
  const place = { clientX: left + width * part, clientY: top + 40 };
  // React makes "leave" from "out".
  plot().dispatchEvent(
    new PointerEvent(type === 'leave' ? 'pointerout' : `pointer${type}`, {
      ...place,
      pointerType: 'touch',
      pointerId: 7,
      bubbles: true,
      cancelable: true,
    }),
  );
}

describe.each(designs)('room for ChartFrame in $id', (design) => {
  const german = ['Fahrplanübertragungsfehler', 'Verspätete Ankunft des vorherigen Schiffes', 'Wetter'];

  test('long names on a phone go on to a next line, and leave room for the chart', async () => {
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <Chart
          along="y"
          height={300}
          x={{ type: 'number', min: 0, max: 60 }}
          y={{ type: 'band', names: german }}
          readout={{ count: 3, title: 'Grund', nameOf: (index) => german[index]!, valueOf: () => 1 }}
        />
      </div>,
      { locale: 'de' },
    );
    slot('chart').parentElement!.style.width = '320px';
    await settleSize();
    const labels = [...document.querySelectorAll<HTMLElement>('[data-slot="chart-axis"][data-axis="y"] > *')];
    expect(labels.map((label) => label.textContent)).toEqual(german);
    for (const label of labels) {
      expect(label.scrollWidth, label.textContent).toBeLessThanOrEqual(label.clientWidth + 1);
      expect(label.scrollHeight, label.textContent).toBeLessThanOrEqual(label.clientHeight + 1);
    }
    expect(plot().clientWidth).toBeGreaterThan(160);
  });

  test('the names of the series and the tools have room on a phone', async () => {
    const long = ['Verspätungsbenachrichtigungen', 'Fahrzeuganmeldungen', 'Gruppenreservierungen'];
    await renderIn(
      design,
      <Chart
        series={long.map((label) => ({ id: label, label, value: '1.234' }))}
        actions={<button type="button">Zeitraum auswählen</button>}
      />,
    );
    slot('chart').parentElement!.style.width = '320px';
    await settleSize();
    const { left, right } = boxOf(slot('chart'));
    for (const name of ['chart-legend-item', 'chart-tools'] as const) {
      for (const element of slots(name)) {
        expect(boxOf(element).left).toBeGreaterThanOrEqual(left - 1);
        expect(boxOf(element).right).toBeLessThanOrEqual(right + 1);
      }
    }
    // One line for each name: a word that is broken letter by letter nobody can read.
    for (const label of slots('chart-legend-label'))
      expect(boxOf(label).width).toBeGreaterThan(boxOf(label).height * 2);
  });

  test('the words of a limit stay in the plot', async () => {
    const words = 'Höchstzulässige Verspätung laut Beförderungsbedingungen';
    await renderIn(design, <Chart thresholds={[{ value: 30, label: words }]} />);
    slot('chart').parentElement!.style.width = '320px';
    await settleSize();
    expectInPlot(slot('chart-threshold-label'));
  });

  test('the words of a limit have room above a low plot, on a phone', async () => {
    const words = 'Höchstzulässige Verspätung laut Beförderungsbedingungen';
    await renderIn(design, <Chart height={130} thresholds={[{ value: 30, label: words }]} />);
    slot('chart').parentElement!.style.width = '320px';
    await settleSize();
    const [name, chart] = [boxOf(slot('chart-line-name')), boxOf(slot('chart'))];
    expect(name.right).toBeLessThanOrEqual(chart.right + 1);
    expect(name.bottom).toBeLessThanOrEqual(boxOf(plot()).top);
    expect(boxOf(plot()).height).toBeGreaterThan(40);
  });

  test.each([3, 30, 57])('the words of a limit at %d stay in the plot when bars lie', async (value) => {
    const words = 'Höchstzulässige Verspätung laut Beförderungsbedingungen';
    await renderIn(
      design,
      <Chart
        along="y"
        x={{ type: 'number', min: 0, max: 60 }}
        y={{ type: 'band', names: days }}
        thresholds={[{ value, label: words, tone: 'danger' }]}
      />,
    );
    slot('chart').parentElement!.style.width = '320px';
    await settleSize();
    expectInPlot(slot('chart-threshold-label'));
  });
});

describe('ChartFrame', () => {
  test('gives an app its element, and what it says about it', async () => {
    const ref = React.createRef<HTMLDivElement>();
    const press = vi.fn();
    await renderIn(
      one,
      <Chart ref={ref} id="tickets" className="mine" aria-describedby="note" data-kind="sales" onKeyDown={press} />,
    );
    expect(ref.current).toBe(slot('chart'));
    expect(ref.current!.id).toBe('tickets');
    expect(ref.current!.className).toBe('mine');
    expect(ref.current!.getAttribute('aria-describedby')).toBe('note');
    expect(ref.current!.dataset['kind']).toBe('sales');
    expect(ref.current!.getAttribute('role')).toBe('group');
    expect(ref.current!.getAttribute('aria-label')).toBe('Tickets');
    plot().focus();
    await userEvent.keyboard('{Home}');
    expect(press).toHaveBeenCalledOnce();
  });

  test('puts the names where the app wants them, or leaves them out', async () => {
    const screen = await renderAgainIn(one, <Chart legend="bottom" description="Per day" actions={<i>Unit</i>} />);
    expect(boxOf(slot('chart-legend')).top).toBeGreaterThanOrEqual(boxOf(slot('chart-body')).bottom);
    expect(slot('chart-description').textContent).toBe('Per day');
    expect(slot('chart-tools').textContent).toBe('Unit');
    await screen.rerender(<Chart legend="none" />);
    expect(slots('chart-legend')).toHaveLength(0);
    expect(slots('chart-description')).toHaveLength(0);
    await screen.rerender(<Chart legendContent={<b>Low to high</b>} />);
    expect(slots('chart-legend')).toHaveLength(0);
    expect(slot('chart-header').textContent).toBe('Low to high');
  });

  test.each(['top', 'bottom'] as const)(
    'takes the height of what is around it, with the names at the %s',
    async (at) => {
      await renderIn(
        one,
        <div style={{ height: 500, display: 'flex' }}>
          <Chart height="fill" legend={at} />
        </div>,
      );
      slot('chart').parentElement!.style.display = 'flex';
      await vi.waitFor(() => expect(slot('chart').offsetHeight).toBe(500));
      expect(plot().clientHeight).toBeGreaterThan(380);
    },
  );

  test('a small chart does not cut its numbers off', async () => {
    await renderIn(
      one,
      <div style={{ inlineSize: 140, display: 'grid' }}>
        <style>{'div:has(> [data-slot="chart"]) { inline-size: 140px !important; }'}</style>
        <Chart
          y={{
            type: 'number',
            min: 0,
            max: 2000,
            format: { style: 'unit', unit: 'millisecond' },
          }}
        />
      </div>,
      { locale: 'en-GB' },
    );
    expect(slot('chart').offsetWidth).toBe(140);
    const labels = document.querySelector('[data-slot="chart-axis"][data-axis="y"]')!;
    await vi.waitFor(() => expect(labels.textContent).toContain('2,000 ms'));
    expect(cutWords(labels)).toEqual([]);
    expect(plot().clientWidth).toBeGreaterThan(50);
  });

  test('a low chart makes room for its table', async () => {
    const screen = await renderIn(one, <Chart height={64} />);
    expect(slot('chart-body').offsetHeight).toBe(64);
    await screen.getByRole('button', { name: 'View as table' }).click();
    expect(slot('chart-body').offsetHeight).toBe(240);
    await screen.getByRole('button', { name: 'View as chart' }).click();
    expect(slot('chart-body').offsetHeight).toBe(64);
  });

  test('the app may own which series are hidden, and the view', async () => {
    const [hide, look] = [vi.fn(), vi.fn()];
    const screen = await renderAgainIn(
      one,
      <Chart hiddenSeries={['cabin']} onHiddenSeriesChange={hide} view="chart" onViewChange={look} />,
    );
    await userEvent.click(slots('chart-legend-item')[0]!);
    expect(hide).toHaveBeenCalledExactlyOnceWith(['cabin', 'deck']);
    await screen.getByRole('button', { name: 'View as table' }).click();
    expect(look).toHaveBeenCalledExactlyOnceWith('table');
    // Nothing happens until the app says so.
    expect(screen.getByTestId('marks').element().textContent).toBe('deck');
    await screen.rerender(<Chart hiddenSeries={['deck']} view="table" />);
    expect([...document.querySelectorAll('thead th, [role="columnheader"]')].map((cell) => cell.textContent)).toEqual([
      'Day',
      'Cabin',
    ]);
  });

  test('begins as the app says, and people go on from there', async () => {
    const screen = await renderIn(one, <Chart defaultHiddenSeries={['deck']} defaultView="table" />);
    expect(slots('chart-plot')).toHaveLength(0);
    await screen.getByRole('button', { name: 'View as chart' }).click();
    expect(screen.getByTestId('marks').element().textContent).toBe('cabin');
    await userEvent.click(slots('chart-legend-item')[0]!);
    expect(screen.getByTestId('marks').element().textContent).toBe('deck cabin');
  });

  test.each(['line', 'area', 'bar', 'point'] as const)(
    'has the sign of a %s in the names and at the pointer',
    async (mark) => {
      await renderIn(one, <Chart mark={mark} />);
      plot().focus();
      await userEvent.keyboard('{Home}');
      expect(slots('chart-key').map((key) => key.dataset['mark'])).toEqual([mark, mark, mark, mark]);
      expect(slots('chart-key-shape')).toHaveLength(mark === 'line' || mark === 'point' ? 4 : 0);
    },
  );

  test('a series may have its own sign, its own colour and no sign at all', async () => {
    const screen = await renderAgainIn(
      one,
      <Chart
        mark={(id) => (id === 'deck' ? 'bar' : 'line')}
        series={[series[0]!, { ...series[1]!, color: 'danger' }]}
      />,
    );
    expect(slots('chart-key').map(({ dataset }) => `${dataset['mark']} ${dataset['color']}`)).toEqual([
      'bar blue',
      'line danger',
    ]);
    await screen.rerender(<Chart mark={null} />);
    expect(slots('chart-key')).toHaveLength(0);
  });

  test('ten places at once, and to both ends', async () => {
    const names = Array.from({ length: 40 }, (_, index) => `Day ${index}`);
    await renderIn(
      one,
      <Chart
        x={{ type: 'band', names }}
        readout={{ count: 40, title: 'Day', nameOf: (index) => names[index]!, valueOf: (_, index) => index }}
      />,
    );
    plot().focus();
    const go = async (keys: string): Promise<string> => {
      await userEvent.keyboard(keys);
      return slot('chart-tooltip-title').textContent;
    };
    expect(await go('{End}')).toBe('Day 39');
    expect(await go('{ArrowRight}')).toBe('Day 39');
    expect(await go('{PageUp}')).toBe('Day 29');
    expect(await go('{Home}')).toBe('Day 0');
    expect(await go('{ArrowLeft}')).toBe('Day 0');
    expect(await go('{PageDown}')).toBe('Day 10');
    // Without a part to choose Shift says nothing. With other keys the browser does something of its own.
    expect(await go('{Shift>}{ArrowRight}{/Shift}')).toBe('Day 11');
    expect(await go('{Alt>}{ArrowRight}{/Alt}')).toBe('Day 11');
  });

  test('says what the keys do here, and which limits there are', async () => {
    const screen = await renderAgainIn(one, <Chart />);
    expect(hint()).toBe('Arrow keys go through the values. Up and down choose one series.');
    await screen.rerender(
      <Chart
        along="y"
        x={{ type: 'number', min: 0, max: 60 }}
        y={{ type: 'band', names: days }}
        onSelect={() => undefined}
        thresholds={[{ value: 40, label: 'Goal 40' }]}
      />,
    );
    expect(hint()).toBe(
      'Arrow keys go through the values. Left and right choose one series. Enter selects the value. Goal 40.',
    );
    await screen.rerender(<Chart series={[series[0]!]} onRangeChange={() => undefined} />);
    expect(hint()).toBe('Arrow keys go through the values. Shift and an arrow choose a part, and Enter takes it.');
  });

  test('a limit that is not on the axis is not drawn at its end', async () => {
    await renderIn(
      one,
      <Chart
        thresholds={[
          { value: 90, label: 'Limit 90' },
          { value: 20, label: 'Goal' },
        ]}
      />,
    );
    expect(slots('chart-threshold').map((limit) => limit.textContent)).toEqual(['Goal']);
  });

  test('with fewer places than before the crosshair goes', async () => {
    const screen = await renderAgainIn(one, <Chart />);
    plot().focus();
    await userEvent.keyboard('{End}');
    expect(slots('chart-tooltip')).toHaveLength(1);
    const readout = { count: 2, title: 'Day', nameOf: (index: number) => days[index]!, valueOf: () => 5 };
    await screen.rerender(<Chart x={{ type: 'band', names: days.slice(0, 2) }} readout={readout} />);
    expect(slots('chart-tooltip')).toHaveLength(0);
    await screen.rerender(<Chart />);
    expect(slots('chart-tooltip')).toHaveLength(0);
    expect(slot('chart-crosshair').hidden).toBe(true);
  });

  test('when the plot goes away, the focus stays near it and nothing is left behind', async () => {
    const after = <button type="button">After</button>;
    const screen = await renderAgainIn(
      one,
      <>
        <Chart />
        {after}
      </>,
    );
    plot().focus();
    await userEvent.keyboard('{Home}');
    await screen.rerender(
      <>
        <Chart status="error" onRetry={() => undefined} />
        {after}
      </>,
    );
    await vi.waitFor(() => expect(document.activeElement?.textContent).toBe('Try again'));
    await screen.rerender(
      <>
        <Chart />
        {after}
      </>,
    );
    await vi.waitFor(() => expect(document.activeElement).toBe(plot()));
    expect(slots('chart-tooltip')).toHaveLength(0);
    expect(slot('chart-crosshair').hidden).toBe(true);
  });

  test('a button of the app in an empty chart may take itself away', async () => {
    function Filtered(): React.ReactElement {
      const [isEmpty, setEmpty] = React.useState(true);
      return (
        <Chart
          status={isEmpty ? 'empty' : 'ready'}
          empty={
            <button type="button" onClick={() => setEmpty(false)}>
              Clear the filter
            </button>
          }
        />
      );
    }
    const screen = await renderIn(one, <Filtered />);
    await screen.getByRole('button', { name: 'Clear the filter' }).click();
    await vi.waitFor(() => expect(document.activeElement).toBe(plot()));
  });

  test('while new data comes the old picture stays, and can be read', async () => {
    await renderIn(one, <Chart status="loading" />);
    expect(slots('skeleton')).toHaveLength(0);
    expect(slot('chart').dataset['loading']).toBe('');
    plot().focus();
    await userEvent.keyboard('{Home}');
    expect(rows()[0]).toBe('Deck 10');
  });

  test('the tooltip goes with the plot when the page scrolls, and not on without it', async () => {
    await renderIn(
      one,
      <div style={{ paddingBlock: '300px 2000px' }}>
        <Chart />
      </div>,
    );
    plot().focus();
    await userEvent.keyboard('{Home}');
    const distance = (): number => Math.round(boxOf(slot('chart-tooltip')).top - boxOf(plot()).top);
    const before = distance();
    scrollBy(0, 100);
    await vi.waitFor(() => expect(boxOf(plot()).top).toBeLessThan(300));
    await vi.waitFor(() => expect(distance()).toBe(before));
    scrollBy(0, 900);
    await vi.waitFor(() => expect(slot('chart-tooltip').checkVisibility({ visibilityProperty: true })).toBe(false));
    scrollTo(0, 0);
    await vi.waitFor(() => expect(slot('chart-tooltip').checkVisibility({ visibilityProperty: true })).toBe(true));
  });

  test('a tap with a finger shows a value until the next tap somewhere else', async () => {
    const [choose, select] = [vi.fn(), vi.fn()];
    await renderIn(
      one,
      <>
        <Chart onRangeChange={choose} onSelect={select} />
        <p>Something else</p>
      </>,
    );
    touch('down', 0.7);
    touch('up', 0.7);
    touch('leave', 0.7);
    await vi.waitFor(() => expect(rows()).toEqual(['Deck 40', 'Cabin 4']));
    expect(select).toHaveBeenCalledExactlyOnceWith({ index: 3, series: null });
    // A finger that goes sideways reads, and chooses nothing.
    touch('down', 0.1);
    touch('move', 0.5);
    await vi.waitFor(() => expect(rows()[0]).toMatch(/No value$/));
    touch('up', 0.5);
    touch('leave', 0.5);
    expect(choose).not.toHaveBeenCalled();
    expect(select).toHaveBeenCalledOnce();
    await settle();
    expect(slots('chart-tooltip')).toHaveLength(1);
    document
      .querySelector('p')!
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
    await vi.waitFor(() => expect(slots('chart-tooltip')).toHaveLength(0));
    // The browser takes the finger to scroll the page.
    touch('down', 0.7);
    await vi.waitFor(() => expect(slots('chart-tooltip')).toHaveLength(1));
    select.mockClear();
    touch('cancel', 0.7);
    touch('up', 0.7);
    await vi.waitFor(() => expect(slots('chart-tooltip')).toHaveLength(0));
    expect(select).not.toHaveBeenCalled();
  });

  test('a press that ends at another place selects nothing', async () => {
    const select = vi.fn();
    await renderIn(one, <Chart onSelect={select} />);
    const { width } = boxOf(plot());
    const drag = (to: number): Promise<void> =>
      userEvent.dragAndDrop(plot(), plot(), {
        sourcePosition: { x: width * 0.1, y: 20 },
        targetPosition: { x: width * to, y: 20 },
      });
    await drag(0.7);
    expect(select).not.toHaveBeenCalled();
    await drag(0.12);
    expect(select).toHaveBeenCalledExactlyOnceWith({ index: 0, series: null });
  });

  test('Escape gives up a drag, and then nothing is chosen', async () => {
    const [choose, select] = [vi.fn(), vi.fn()];
    await renderIn(one, <Chart onRangeChange={choose} onSelect={select} />);
    await settle();
    const { left, top, width } = boxOf(plot());
    const move = (type: string, part: number): boolean =>
      plot().dispatchEvent(
        new PointerEvent(type, {
          clientX: left + width * part,
          clientY: top + 20,
          bubbles: true,
          pointerType: 'mouse',
        }),
      );
    // Made events have no pointer that the browser knows.
    vi.spyOn(plot(), 'setPointerCapture').mockImplementation(() => undefined);
    plot().focus();
    move('pointerdown', 0.1);
    move('pointermove', 0.7);
    await vi.waitFor(() => expect(slot('chart-range').hidden).toBe(false));
    expect(slot('chart-range').dataset['dragging']).toBe('');
    // All of Monday to Thursday, and not from the middle to the middle.
    expect(boxOf(slot('chart-range')).left).toBeCloseTo(left, 0);
    expect(boxOf(slot('chart-range')).width / width).toBeCloseTo(0.8, 2);
    await userEvent.keyboard('{Escape}');
    expect(slot('chart-range').hidden).toBe(true);
    move('pointermove', 0.9);
    move('pointerup', 0.9);
    expect(slot('chart-range').hidden).toBe(true);
    expect(choose).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
  });

  test('a place that is chosen is said, also when that comes later', async () => {
    function Choosing(): React.ReactElement {
      const [chosen, setChosen] = React.useState(-1);
      return (
        <Chart
          onSelect={({ index }) => setChosen(index)}
          readout={{
            count: 5,
            title: 'Day',
            nameOf: (index) => days[index]!,
            valueOf: () => 7,
            noteOf: (index) => (index === chosen ? 'selected' : undefined),
          }}
        />
      );
    }
    await renderIn(one, <Choosing />);
    plot().focus();
    await userEvent.keyboard('{Home}');
    await vi.waitFor(() => expect(spoken()).toBe('Mon: Deck 7, Cabin 7'));
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(spoken()).toBe('Mon, selected: Deck 7, Cabin 7'));
  });

  test('names that are shorter now have their room back', async () => {
    const chart = (names: string[]): React.ReactElement => (
      <Chart
        x={{ type: 'band', names }}
        readout={{ count: names.length, title: '', nameOf: (index) => names[index]!, valueOf: () => 1 }}
      />
    );
    const xLabels = (): string[] =>
      [...document.querySelectorAll('[data-slot="chart-axis"][data-axis="x"] > *')].map((label) => label.textContent);
    const screen = await renderAgainIn(one, chart(days.map((name) => `${name}, a very long name for a day`)));
    await settle();
    expect(xLabels().length).toBeLessThan(5);
    await screen.rerender(chart(days));
    await vi.waitFor(() => expect(xLabels()).toEqual(days));
  });

  test('from right to left the pointer, a drag and Shift go the other way too', async () => {
    const tell = vi.fn();
    await renderIn(one, <Chart onRangeChange={tell} />, { direction: 'rtl' });
    const { width } = boxOf(plot());
    await userEvent.hover(plot(), { position: { x: width * 0.9, y: 20 } });
    expect(rows()[0]).toBe('Deck 10');
    await userEvent.dragAndDrop(plot(), plot(), {
      sourcePosition: { x: width * 0.9, y: 20 },
      targetPosition: { x: width * 0.5, y: 20 },
    });
    expect(tell).toHaveBeenLastCalledWith([0, 2]);
    plot().focus();
    await userEvent.keyboard('{Home}{Shift>}{ArrowLeft}{/Shift}{Enter}');
    expect(tell).toHaveBeenLastCalledWith([0, 1]);
  });

  test.each(['none', 'active'] as const)(
    'each colour has its own dash, pattern and shape, forced colours: %s',
    async (forced) => {
      await commands.emulateMedia({ forcedColors: forced });
      const colors = ['blue', 'orange', 'teal', 'yellow', 'purple', 'pink', 'green', 'gray'] as const;
      await renderIn(one, <Chart series={colors.map((color) => ({ id: color, label: color, color }))} />);
      const keys = slots('chart-key');
      for (const name of ['--ui-category-dash', '--ui-category-texture']) {
        expect(new Set(keys.map((key) => getComputedStyle(key).getPropertyValue(name))).size, name).toBe(colors.length);
      }
      expect(new Set(keys.map((key) => key.querySelector('path')!.getAttribute('d'))).size).toBe(colors.length);
    },
  );
});

test.each(packagedDesigns)(
  'the HTML of a server has the height and no style, and React goes on in it, in $id',
  async (design) => {
    const own = { height: 130, series: [{ id: 'a', label: 'A', values: [1, 2, 3], counts: [1, 2, 3] }] };
    const charts = (
      <DesignProvider design={design} locale="en-GB" timeZone="UTC">
        <Chart height={130} thresholds={[{ value: 5, label: 'Limit' }]} />
        <TimeSeriesChart {...own} label="Time" times={[0, 1000, 2000]} />
        <BarChart {...own} label="Bars" title="Day" names={days.slice(0, 3)} showValues />
        <Histogram {...own} label="Buckets" title="Late" edges={[0, 1, 2, 3]} range={[1, 2]} />
        <ScatterChart
          {...own}
          label="Points"
          title="Ship"
          points={[{ id: '1', label: 'One', x: 1, y: 2 }]}
          x={{ label: 'X' }}
          y={{ label: 'Y' }}
        />
        <PieChart
          height={130}
          label="Shares"
          title="Kind"
          valueLabel="Sold"
          slices={[{ id: 'a', label: 'A', value: 1 }]}
        />
      </DesignProvider>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(charts);
    // A strict content policy blocks a style. The one of the test itself is around the first chart.
    expect([...container.querySelectorAll('[data-slot="chart"] [style], [data-slot="chart"][style]')]).toHaveLength(0);
    document.body.append(container);
    await renderIn(design, null);
    const heights = (): number[] =>
      [...container.querySelectorAll<HTMLElement>('[data-slot="chart-body"]')].map((body) => body.offsetHeight);
    expect(heights()).toEqual([130, 130, 130, 130, 130, 130]);
    const root = hydrateRoot(container, charts);
    await vi.waitFor(() => expect(container.querySelectorAll('[data-slot="chart-marks"]')).toHaveLength(6));
    expect(heights()).toEqual([130, 130, 130, 130, 130, 130]);
    root.unmount();
    container.remove();
  },
);

/** Each with only what it must have, and what all charts take. */
const kinds: Record<string, (options: ChartOptions) => React.ReactElement> = {
  TimeSeriesChart: (options) => (
    <TimeSeriesChart {...options} times={[0, 1000]} series={[{ id: 'a', label: 'A', values: [1, 2] }]} />
  ),
  BarChart: (options) => (
    <BarChart {...options} title="Day" names={['Mon']} series={[{ id: 'a', label: 'A', values: [1] }]} />
  ),
  Histogram: (options) => (
    <Histogram {...options} title="Late" edges={[0, 1]} series={[{ id: 'a', label: 'A', counts: [1] }]} />
  ),
  ScatterChart: (options) => (
    <ScatterChart
      {...options}
      title="Ship"
      points={[{ id: '1', label: 'One', x: 1, y: 2 }]}
      series={[{ id: 'a', label: 'A' }]}
      x={{ label: 'X' }}
      y={{ label: 'Y' }}
    />
  ),
  PieChart: (options) => (
    <PieChart {...options} title="Kind" valueLabel="Sold" slices={[{ id: 'a', label: 'A', value: 1 }]} />
  ),
};

test('one series can have a note of its own', async () => {
  await renderIn(
    one,
    <Chart
      tooltip="one"
      readout={{
        count: 5,
        title: 'Day',
        nameOf: (index) => days[index]!,
        valueOf: () => 7,
        noteOf: (_, id) => (id === 'cabin' ? 'an estimate' : undefined),
      }}
    />,
  );
  plot().focus();
  await userEvent.keyboard('{Home}');
  await vi.waitFor(() => expect(spoken()).toBe('Mon: Deck 7, Cabin 7'));
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  await vi.waitFor(() => expect(spoken()).toBe('Mon, an estimate: Cabin 7'));
  expect(slot('chart-tooltip-title').textContent).toBe('Mon (an estimate)');
});

test.each(Object.entries(kinds))('%s passes on what every chart takes', async (_, make) => {
  const ref = React.createRef<HTMLDivElement>();
  const [look, retry] = [vi.fn(), vi.fn()];
  const screen = await renderAgainIn(
    one,
    make({
      ref,
      id: 'mine',
      className: 'own',
      'aria-describedby': 'note',
      label: 'Name',
      description: 'What to see',
      height: 120,
      legend: 'none',
      actions: <i>Unit</i>,
      onViewChange: look,
    }),
  );
  const chart = slot('chart');
  expect(ref.current).toBe(chart);
  expect([chart.id, chart.className, chart.getAttribute('aria-describedby'), chart.getAttribute('aria-label')]).toEqual(
    ['mine', 'own', 'note', 'Name'],
  );
  expect(slot('chart-description').textContent).toBe('What to see');
  expect(slot('chart-body').offsetHeight).toBe(120);
  expect(slots('chart-legend')).toHaveLength(0);
  expect(slot('chart-tools').textContent).toBe('Unit');
  await screen.getByRole('button', { name: 'View as table' }).click();
  expect(look).toHaveBeenCalledExactlyOnceWith('table');
  await screen.rerender(make({ label: 'Name', legend: 'top', status: 'error', onRetry: retry }));
  expect(slot('chart').dataset['legend']).toBe('top');
  await screen.getByRole('button', { name: 'Try again' }).click();
  expect(retry).toHaveBeenCalledOnce();
  await screen.rerender(make({ label: 'Name', status: 'empty', empty: 'Nothing today' }));
  expect(slot('chart-state').textContent).toBe('Nothing today');
  await screen.rerender(make({ label: 'Name', status: 'loading', view: 'table' }));
  expect(slot('chart').getAttribute('aria-busy')).toBe('true');
  expect(slots('chart-table')).toHaveLength(1);
});
