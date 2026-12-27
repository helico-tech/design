import type { SeriesColor } from './series';

/**
 * A shape for each colour, 10 by 10 around 0. About one man in twelve takes the blue line for the purple one, and nobody
 * sees colours on grey paper, so every line has its shape at its end, in the legend and in the tooltip.
 */
const shapes: Readonly<Record<SeriesColor, string>> = {
  blue: 'M0-4.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9z',
  orange: 'M-4-4h8v8h-8z',
  teal: 'M0-5 5 4h-10z',
  yellow: 'M0-5.5 5.5 0 0 5.5-5.5 0z',
  purple: 'M0 5-5-4h10z',
  pink: 'M-1.7-5h3.4v3.3H5v3.4H1.7V5h-3.4V1.7H-5v-3.4h3.3z',
  green: 'M-2.6-4.5h5.2L5.2 0 2.6 4.5h-5.2L-5.2 0z',
  gray: 'M0-4.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM0-2a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',
  success: 'M0-4.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9z',
  warning: 'M0-5 5 4h-10z',
  danger: 'M-3.2-5 0-1.8 3.2-5 5-3.2 1.8 0 5 3.2 3.2 5 0 1.8-3.2 5-5 3.2-1.8 0-5-3.2z',
  info: 'M0-5.5 5.5 0 0 5.5-5.5 0z',
};

/** Takes `--ui-category-line` of the element with `data-color` around it. Decoration: the words stand beside it. */
export function SeriesShape({ color, slot }: { color: SeriesColor; slot: string }): React.ReactElement {
  return (
    <svg data-slot={slot} viewBox="-6 -6 12 12" width="12" height="12" aria-hidden="true">
      <path d={shapes[color]} fillRule="evenodd" />
    </svg>
  );
}
