'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { usePicked } from '../core/store';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';
import { layerProps } from '../layer/layer';
import { type ChartCursor, type ChartPlace, markedSeries } from './cursor';
import { type ChartReadout, columnsOf } from './readout';
import { ChartKey, type DrawnSeries } from './legend';

export interface ChartTooltipProps {
  readout: ChartReadout;
  series: readonly DrawnSeries[];
  cursor: ChartCursor;
  plot: HTMLElement;
  /** Where the place is, in pixels from the left and the top of the plot. */
  pointOf: (place: ChartPlace) => { x: number; y: number | null };
  /** Only the series that the place is about. */
  only: boolean;
}

/** From the crosshair, and from the edges of the window. */
const distance = 12;

/** All values at the crosshair. It draws only itself again when the crosshair moves. */
export function ChartTooltip(props: ChartTooltipProps): React.ReactElement | null {
  const place = usePicked(props.cursor, (value) => value.place);
  const isDragging = usePicked(props.cursor, ({ drag }) => drag !== null);
  const { portal } = useDesign();
  if (!place || isDragging || !portal || place.index >= props.readout.count) return null;
  return createPortal(<Panel {...props} place={place} />, portal);
}

function Panel({
  readout,
  series,
  cursor,
  plot,
  pointOf,
  only,
  place,
}: ChartTooltipProps & { place: ChartPlace }): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  const marked = usePicked(cursor, markedSeries);
  const stand = React.useEffectEvent(() => {
    const panel = ref.current;
    if (!panel) return;
    const around = plot.getBoundingClientRect();
    const { x, y } = pointOf(place);
    const { offsetWidth: width, offsetHeight: height } = panel;
    const atRight = around.left + x + distance;
    const atLeft = around.left + x - distance - width;
    const isRight = x < around.width / 2 ? atRight + width < innerWidth - 8 : atLeft < 8;
    const top = around.top + (y === null ? distance : y - height / 2);
    panel.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, isRight ? atRight : atLeft))}px`;
    panel.style.top = `${Math.max(8, Math.min(innerHeight - height - 8, top))}px`;
    // People who use the keys may scroll on. Without its chart it would say nothing.
    panel.style.visibility = around.bottom < 0 || around.top > innerHeight ? 'hidden' : '';
  });
  // After each move: the words may be wider now.
  React.useLayoutEffect(() => stand());
  React.useEffect(() => {
    const move = (): void => stand();
    // Also of a part of the page.
    addEventListener('scroll', move, { capture: true, passive: true });
    addEventListener('resize', move);
    return () => {
      removeEventListener('scroll', move, { capture: true });
      removeEventListener('resize', move);
    };
  }, []);
  const rows = columnsOf(readout, series, only ? place.series : null);
  const note = readout.noteOf?.(place.index, place.series);
  return (
    // The live region of the chart says the same.
    <div {...layerProps('panel')} ref={ref} data-slot="chart-tooltip" aria-hidden="true">
      <div data-slot="chart-tooltip-title">
        {readout.nameOf(place.index)}
        {note ? ` (${note})` : null}
      </div>
      {rows.map(({ id, label, color, mark, format }) => (
        <div
          key={id}
          data-slot="chart-tooltip-row"
          data-dimmed={color && marked !== null && marked !== id ? '' : undefined}
        >
          {color && mark ? <ChartKey color={color} mark={mark} /> : null}
          <span data-slot="chart-tooltip-label">{label}</span>
          <span data-slot="chart-tooltip-value">
            <FormattedNumber value={readout.valueOf(id, place.index)} format={format} />
          </span>
        </div>
      ))}
    </div>
  );
}
