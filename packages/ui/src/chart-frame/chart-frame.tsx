'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { nearestTo } from '../core/chart/reduce';
import { seriesColorOf } from '../core/chart/series';
import { useElementSize } from '../core/chart/use-size';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { useLocale } from '../core/locale';
import { PanelToolsContext } from '../core/panel-tools';
import { partOf } from '../core/part';
import { ScrollPart } from '../core/scroll-part';
import { useControlled } from '../core/use-controlled';
import { useDesign } from '../design/provider';
import { EmptyState } from '../empty-state/empty-state';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Skeleton } from '../skeleton/skeleton';
import { AxisLabels, GridLines } from './axes';
import type { chartFrameSpec } from './chart-frame.spec';
import { Crosshair } from './crosshair';
import { type ChartPlace, createCursor, noCursor, useSyncedCursor } from './cursor';
import { ChartLegend, type ChartMark, type ChartSeries, type DrawnSeries } from './legend';
import { type ChartPlot, roomBeside } from './plot';
import { ChartLive, type ChartReadout, ChartTable } from './readout';
import { type ChartAxis, makeScale } from './scales';
import { ChartTooltip } from './tooltip';
import { usePlotEvents } from './use-plot-events';

type Attributes = typeof chartFrameSpec.attributes;

export type ChartStatus = Attributes['status'][number];

/** A line with a name. */
export interface ChartLine {
  /** Stands at the line: "Limit 500 ms". In a low chart it stands above the plot. */
  label: string;
  tone?: (typeof chartFrameSpec.attributes.tone)[number];
}

export interface ChartThreshold extends ChartLine {
  value: number;
}

/** What every chart of this library takes. */
export interface ChartOptions extends Omit<React.ComponentProps<'div'>, 'children' | 'onSelect'> {
  /** The name of the chart, for people who hear the page. A title that everybody sees is of the `Card` or panel around it. */
  label: string;
  /** What to see in it, above the chart. */
  description?: React.ReactNode;
  /** Of the plot with its axes, in pixels: known before there is data, so nothing moves when it comes. `fill` takes what the parent has. */
  height?: number | 'fill';
  /**
   * Off for a chart with one series, whose name is already in the title. With `height="fill"` in a `Panel` the button for the
   * table then stands beside that title.
   */
  legend?: Attributes['legend'][number];
  /** The ids of the series that people have switched off in the legend. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** `loading` keeps an old picture, and shows a grey one when there is none. `ready` without any data is `empty`. */
  status?: ChartStatus;
  /** In place of the chart. Say why there is nothing: `<EmptyState kind="no-results" ... />`. */
  empty?: React.ReactNode;
  /** With `status="error"`. */
  onRetry?: () => void;
  /** The same data as a table. A button beside the legend switches, always. */
  view?: 'chart' | 'table';
  defaultView?: 'chart' | 'table';
  onViewChange?: (view: 'chart' | 'table') => void;
  /** Beside the button for the table, such as a `Select` for the unit. */
  actions?: React.ReactNode;
}

/** Of a chart in which nothing can be hidden: its parts are one whole, or one is only there to compare with the other. */
export type WholeChartOptions = Omit<ChartOptions, 'defaultHiddenSeries' | 'hiddenSeries' | 'onHiddenSeriesChange'>;

export interface ChartFrameProps extends ChartOptions {
  series: readonly ChartSeries[];
  /** How the series are drawn, for their sign in the legend. */
  mark?: ChartMark | null | ((id: string) => ChartMark);
  /** From left to right. Leave both axes out for a chart without them, such as a pie. */
  x?: ChartAxis | ((series: readonly DrawnSeries[]) => ChartAxis);
  /** From the bottom to the top, and names from the top. A function gets the series that show, so the axis can fit them. */
  y?: ChartAxis | ((series: readonly DrawnSeries[]) => ChartAxis);
  /** The axis along which the crosshair goes. */
  along?: 'x' | 'y';
  /** The places on that axis, going up. Leave it out for names: then a place is the index of its name. */
  places?: ArrayLike<number>;
  readout: ChartReadout;
  /** Where the dot of the crosshair stands. `false` for marks that need none, such as bars. */
  dots?: boolean | ((series: string, index: number, plot: ChartPlot) => number | null | undefined);
  /** The line at the pointer. `false` when the marks show it themselves. */
  crosshair?: boolean;
  /** In place of the names of the series, such as the colours of a scale. */
  legendContent?: React.ReactNode;
  /** Whether a press on a name hides its series. Not when they are the parts of one whole: without one it is another whole. */
  canHide?: boolean;
  /** How much of the axis a place takes, as a bucket does. Names have their own room, and other values none. */
  spanOf?: (value: number) => readonly [from: number, to: number];
  /** What the tooltip has: all series at the place, or only the one that the pointer is at. */
  tooltip?: 'all' | 'one';
  /** For marks that are not above each other, such as slices or points. Pixels from the left and the top of the plot. */
  findPlace?: (point: { x: number; y: number }, plot: ChartPlot) => ChartPlace | null;
  /** When a place is a series itself, as a slice is. Then the others step back at the crosshair. */
  seriesOf?: (index: number) => string;
  /** The other way round, for the tooltip and the keys. */
  pointOf?: (place: ChartPlace, plot: ChartPlot) => { x: number; y: number | null };
  thresholds?: readonly ChartThreshold[];
  /** What stands across `along` and the marks draw themselves, such as events. They leave the names out in a `low` plot. */
  lines?: readonly ChartLine[];
  /** The part that people have chosen, in the unit of the axis. */
  range?: readonly [from: number, to: number] | null;
  /** Lets people choose a part: with a drag, or with Shift and the arrows and then Enter. `null` when they press Escape. */
  onRangeChange?: (range: [from: number, to: number] | null) => void;
  /** A press on a place, or Enter. */
  onSelect?: (place: ChartPlace) => void;
  /** Draws the data. It is called again when the size, the data or the shown series change, and not for the crosshair. */
  children: (plot: ChartPlot) => React.ReactNode;
}

const noSeries: readonly string[] = [];

/**
 * Fewer pixels than this, and a name at a line hides too much of the data. Above the plot it makes that lower still, so this
 * never goes to and fro.
 */
const lowPlot = 130;

/** A chart without axes still has a plot, from 0 to 1. */
const plainAxis: ChartAxis = { type: 'number', min: 0, max: 1 };

/**
 * Labels grow and never shrink: with a smaller one there would be more ticks, then a larger one, and so on for ever. Other
 * names begin again.
 */
function useLabelRoom(
  axis: ChartAxis | undefined,
  least: number,
  gap: number,
): { room: number; key: string; onMeasure: (size: number, isNew: boolean) => void } {
  const key = axis?.type === 'band' ? axis.names.join('\n') : (axis?.type ?? '');
  const [measured, setMeasured] = React.useState({ key, room: least });
  const onMeasure = React.useCallback(
    (size: number, isNew: boolean) => {
      const room = Math.max(least, Math.ceil((size + gap) / 8) * 8);
      setMeasured((before) => {
        const next = isNew || before.key !== key ? room : Math.max(before.room, room);
        return before.key === key && before.room === next ? before : { key, room: next };
      });
    },
    [key, least, gap],
  );
  return { room: measured.key === key ? measured.room : least, key, onMeasure };
}

/** What is drawn, with the keyboard in it. Without data it goes, and people must not start again at the top of the page. */
function ChartView({ children }: { children: React.ReactNode }): React.ReactElement {
  const part = useFocusAfterRemoval<HTMLDivElement>(undefined);
  return (
    <div ref={part} data-slot="chart-view">
      {children}
    </div>
  );
}

/** People who hear the page get it with each value. */
function AxisTitle({ axis, of }: { axis: 'x' | 'y'; of: ChartAxis | undefined }): React.ReactElement | null {
  if (of?.type !== 'number' || !of.title) return null;
  return (
    <div data-slot="chart-axis-title" data-axis={axis} aria-hidden="true">
      {of.title}
    </div>
  );
}

/** Above a low plot, each with a short piece of its line. */
function LineNames({
  along,
  limits,
  lines,
}: {
  along: 'x' | 'y';
  limits: readonly ChartLine[];
  lines: readonly ChartLine[] | undefined;
}): React.ReactElement | null {
  const all = [...limits, ...(lines ?? [])];
  if (all.length === 0) return null;
  const across = along === 'x' ? 'y' : 'x';
  return (
    <div data-slot="chart-lines">
      {all.map(({ label, tone = 'neutral' }, index) => (
        <span
          // oxlint-disable-next-line react/no-array-index-key -- Two lines may have one name.
          key={`${index} ${label}`}
          data-slot="chart-line-name"
          data-axis={index < limits.length ? across : along}
          data-tone={tone}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

/** What stands in place of the chart. The app may have a button in it that brings the chart back. */
function ChartState({ children }: { children: React.ReactNode }): React.ReactElement {
  const part = useFocusAfterRemoval<HTMLDivElement>(undefined);
  return (
    <ScrollPart ref={part} slot="chart-state">
      {children}
    </ScrollPart>
  );
}

/**
 * What all charts share: size, scales, axes, grid, legend, crosshair, tooltip, choosing a part, and the same data as a table
 * and in words. Use one of the charts, such as `TimeSeriesChart`; this is for a kind that the library does not have. A chart
 * brings marks as its children, and they only draw.
 */
export function ChartFrame({
  label,
  description,
  height = 240,
  legend = 'top',
  hiddenSeries,
  defaultHiddenSeries = noSeries,
  onHiddenSeriesChange,
  status: ownStatus = 'ready',
  empty,
  onRetry,
  view: ownView,
  defaultView = 'chart',
  onViewChange,
  actions,
  series,
  mark = 'line',
  x,
  y,
  along = 'x',
  places,
  readout,
  dots = true,
  crosshair = true,
  legendContent,
  canHide = true,
  spanOf,
  tooltip = 'all',
  findPlace,
  seriesOf,
  pointOf,
  thresholds,
  lines,
  range,
  onRangeChange,
  onSelect,
  children,
  ...props
}: ChartFrameProps): React.ReactElement {
  const { strings, direction, timeZone } = useDesign();
  const locale = useLocale();
  const hintId = React.useId();
  const [plotElement, setPlotElement] = React.useState<HTMLDivElement | null>(null);
  const size = useElementSize(plotElement);
  const [cursor] = React.useState(createCursor);
  const [hidden, setHidden] = useControlled(hiddenSeries, defaultHiddenSeries, (next) =>
    onHiddenSeriesChange?.([...next]),
  );
  const [view, setView] = useControlled(ownView, defaultView, onViewChange);

  const drawn: DrawnSeries[] = series.map((one, index) => ({
    ...one,
    color: seriesColorOf(index, one.color),
    mark: typeof mark === 'function' ? mark(one.id) : mark,
  }));
  const shown = drawn.filter(({ id }) => !hidden.includes(id));
  const xAxis = typeof x === 'function' ? x(shown) : x;
  const yAxis = typeof y === 'function' ? y(shown) : y;
  const isMirrored = direction === 'rtl';
  const xLabels = useLabelRoom(xAxis, 56, 8);
  const yLabels = useLabelRoom(yAxis, 16, 4);

  let plot: ChartPlot | null = null;
  if (size) {
    const shared = { locale, timeZone };
    const xScale = makeScale(xAxis ?? plainAxis, {
      ...shared,
      size: size.width,
      reversed: isMirrored,
      room: xLabels.room,
    });
    // Names go down as a list does, and numbers go up.
    const goesUp = yAxis?.type !== 'band';
    const yScale = makeScale(yAxis ?? plainAxis, {
      ...shared,
      size: size.height,
      reversed: goesUp,
      room: yLabels.room,
    });
    plot = { ...size, x: xScale, y: yScale, series: shown, mirrored: isMirrored, low: size.height < lowPlot, cursor };
  }

  // At the end of the axis it would be a line at another value.
  const limits = (thresholds ?? []).filter(({ value }) => {
    const scale = along === 'x' ? plot?.y : plot?.x;
    return scale && value >= scale.min && value <= scale.max;
  });

  const status = ownStatus === 'ready' && readout.count === 0 ? 'empty' : ownStatus;
  const hasPicture = readout.count > 0 && (status === 'ready' || status === 'loading');
  const alongAxis = along === 'x' ? xAxis : yAxis;
  useSyncedCursor(cursor, alongAxis !== undefined && alongAxis.type !== 'band');
  const valueAt = (index: number): number => places?.[index] ?? index;
  const [first, last] =
    alongAxis?.type === 'time'
      ? [alongAxis.from, alongAxis.to]
      : alongAxis?.type === 'number'
        ? [alongAxis.min, alongAxis.max]
        : [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
  /** What the chart shows, for the keys and the table too: nothing before its first time, and nothing of a hidden series. */
  const isSeen = (index: number): boolean => {
    if (seriesOf && !shown.some(({ id }) => id === seriesOf(index))) return false;
    return !places || (places[index]! >= first && places[index]! <= last);
  };
  // New values came, and old ones went: the crosshair stays at its time, and that has another index now.
  React.useLayoutEffect(() => {
    const { place, at } = cursor.get();
    if (!place) return;
    const isSame = at !== null && place.index < readout.count && valueAt(place.index) === at;
    const index = isSame ? place.index : places && at !== null ? nearestTo(places, at) : null;
    if (index === null || !isSeen(index)) return cursor.set({ ...noCursor, legend: cursor.get().legend });
    const own = seriesOf ? seriesOf(index) : place.series;
    if (!isSame || own !== place.series) cursor.set({ place: { index, series: own }, at: valueAt(index) });
  });
  // Without the plot nothing points at a place any more.
  React.useLayoutEffect(() => {
    if (!plotElement) cursor.set({ ...noCursor });
  }, [cursor, plotElement]);
  const dotOf =
    dots && plot
      ? (id: string, index: number): number | null | undefined => {
          // The place may be of the data before, until the effect above.
          if (index >= readout.count) return null;
          return typeof dots === 'function' ? dots(id, index, plot) : readout.valueOf(id, index);
        }
      : undefined;
  const spanAt = (value: number): readonly [number, number] => {
    if (spanOf) return spanOf(value);
    return alongAxis?.type === 'band' ? [value - 0.5, value + 0.5] : [value, value];
  };
  const placeOf = (place: ChartPlace): { x: number; y: number | null } => {
    if (!plot) return { x: 0, y: null };
    if (pointOf) return pointOf(place, plot);
    const own = plot[along].at(valueAt(place.index));
    const value = place.series === null ? null : dotOf?.(place.series, place.index);
    const other = value === null || value === undefined ? null : plot[along === 'x' ? 'y' : 'x'].at(value);
    // Over a bar that lies the tooltip stands at the pointer's height, and that is the bar.
    return along === 'x' ? { x: own, y: other } : { x: other ?? plot.width / 2, y: own };
  };
  const events = usePlotEvents({
    plot,
    along,
    mirrored: isMirrored,
    count: readout.count,
    valueAt,
    places,
    findPlace,
    seriesOf,
    isSeen,
    chosen: range ?? null,
    onRangeChange,
    onSelect,
  });

  // Without a legend that button would have a line of its own above the chart. In a panel there is room beside the title.
  const panel = React.useContext(PanelToolsContext);
  const isInPanel = panel !== null && height === 'fill' && legend === 'none' && !hasContent(actions);
  const claim = panel?.claim;
  React.useLayoutEffect(() => (isInPanel ? claim?.() : undefined), [isInPanel, claim]);

  const strut = typeof height === 'number' ? height : undefined;
  const isTable = view === 'table';
  const list =
    legend === 'none' ? null : hasContent(legendContent) ? (
      legendContent
    ) : (
      <ChartLegend
        label={label}
        series={drawn}
        hidden={hidden}
        onHiddenChange={drawn.length > 1 && canHide ? setHidden : undefined}
        cursor={cursor}
      />
    );

  const viewButton = (
    <IconButton
      size="sm"
      label={isTable ? strings.showChart : strings.showTable}
      icon={<Icon name={isTable ? 'chart' : 'table'} />}
      onClick={() => setView(isTable ? 'chart' : 'table')}
    />
  );

  let picture: React.ReactNode;
  if (status === 'error') picture = <EmptyState kind="error" title={strings.chartFailed} onRetry={onRetry} />;
  else if (status === 'empty') picture = empty ?? <EmptyState title={strings.chartEmpty} />;
  else if (!hasPicture) picture = <Skeleton shape="block" />;

  const hint = [
    strings.chartHint,
    shown.length > 1 && !seriesOf && (along === 'x' ? strings.chartHintUpDown : strings.chartHintLeftRight),
    onRangeChange && strings.chartHintRange,
    onSelect && strings.chartHintSelect,
    // The lines are only to see.
    ...(thresholds ?? []).map(({ label: words }) => `${words}.`),
  ];

  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
      role="group"
      {...props}
      aria-label={label}
      aria-busy={ownStatus === 'loading' || undefined}
      data-slot="chart"
      data-status={status}
      data-loading={status === 'loading' ? '' : undefined}
      data-legend={legend}
      data-fill={height === 'fill' ? '' : undefined}
    >
      {hasContent(description) ? <div data-slot="chart-description">{description}</div> : null}
      {isInPanel ? (
        panel.place && createPortal(viewButton, panel.place)
      ) : (
        <div data-slot="chart-header">
          {legend === 'top' ? list : null}
          <div data-slot="chart-tools">
            {actions}
            {viewButton}
          </div>
        </div>
      )}
      <div data-slot="chart-body">
        {/* The height as an attribute: a strict content policy blocks a style in the HTML of a server. */}
        <svg data-slot="chart-size" width="1" height={strut ?? 1} aria-hidden="true" />
        {picture ? <ChartState>{picture}</ChartState> : null}
        {!picture && isTable ? <ChartTable label={label} readout={readout} series={shown} isSeen={isSeen} /> : null}
        {picture || isTable ? null : (
          <ChartView>
            <AxisTitle axis="y" of={yAxis} />
            {plot?.low ? <LineNames along={along} limits={limits} lines={lines} /> : null}
            {plot && yAxis ? (
              <AxisLabels
                key={`y ${yLabels.key}`}
                axis="y"
                ticks={plot.y.ticks}
                size={plot.height}
                band={plot.y.band}
                onMeasure={yLabels.onMeasure}
              />
            ) : null}
            <div
              {...events}
              ref={setPlotElement}
              role="application"
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- The arrow keys go through the values.
              tabIndex={0}
              aria-label={label}
              aria-describedby={hintId}
              data-slot="chart-plot"
              data-mirrored={isMirrored ? '' : undefined}
            >
              {plot ? (
                <>
                  <GridLines
                    plot={plot}
                    x={xAxis && xAxis.type !== 'band' ? plot.x : null}
                    y={yAxis && yAxis.type !== 'band' ? plot.y : null}
                  />
                  <Crosshair
                    plot={plot}
                    along={along}
                    valueAt={valueAt}
                    spanOf={spanAt}
                    range={range}
                    line={crosshair}
                    dotOf={dotOf}
                  />
                  <div data-slot="chart-marks">{children(plot)}</div>
                  {limits.map(({ value, label: words, tone = 'neutral' }) => {
                    const scale = along === 'x' ? plot.y : plot.x;
                    const share = 1 - partOf(value, scale.min, scale.max);
                    const at = along === 'x' || isMirrored ? share : 1 - share;
                    return (
                      <div
                        key={`${value} ${words}`}
                        data-slot="chart-threshold"
                        data-axis={along === 'x' ? 'y' : 'x'}
                        data-tone={tone}
                        // Where its words have no room: above a line that lies, before one that stands.
                        data-edge={at < (along === 'x' ? 0.3 : 0.5) ? 'start' : undefined}
                        style={{ '--ui-at': at, '--ui-room': roomBeside(at, plot) } as React.CSSProperties}
                      >
                        {plot.low ? null : <span data-slot="chart-threshold-label">{words}</span>}
                      </div>
                    );
                  })}
                </>
              ) : null}
            </div>
            {plot && xAxis ? (
              <AxisLabels
                key={`x ${xLabels.key}`}
                axis="x"
                ticks={plot.x.ticks}
                size={plot.width}
                onMeasure={xLabels.onMeasure}
              />
            ) : null}
            <AxisTitle axis="x" of={xAxis} />
          </ChartView>
        )}
      </div>
      {legend === 'bottom' ? list : null}
      <span id={hintId} hidden>
        {hint.filter(Boolean).join(' ')}
      </span>
      {hasPicture ? (
        <ChartLive
          readout={readout}
          series={shown}
          cursor={cursor}
          nameAt={(value) => readout.nameOf(places ? (nearestTo(places, value) ?? 0) : value)}
        />
      ) : null}
      {hasPicture && plot && plotElement && !isTable ? (
        <ChartTooltip
          readout={readout}
          series={shown}
          cursor={cursor}
          plot={plotElement}
          pointOf={placeOf}
          only={tooltip === 'one'}
        />
      ) : null}
    </div>
  );
}
