export const chartFrameSpec = {
  name: 'chart-frame',
  slots: [
    'chart',
    'chart-header',
    'chart-description',
    'chart-legend',
    'chart-legend-item',
    'chart-legend-label',
    'chart-legend-value',
    'chart-key',
    'chart-key-shape',
    'chart-tools',
    'chart-body',
    'chart-size',
    'chart-view',
    'chart-axis',
    'chart-axis-label',
    // What an axis measures: above the one at the side, and below the end of the other.
    'chart-axis-title',
    'chart-plot',
    'chart-grid',
    'chart-grid-line',
    'chart-marks',
    'chart-series',
    'chart-threshold',
    'chart-threshold-label',
    // In a low plot the names of its lines have no room, and stand above it.
    'chart-lines',
    'chart-line-name',
    'chart-range',
    'chart-crosshair',
    'chart-dot',
    'chart-dot-shape',
    'chart-tooltip',
    'chart-tooltip-title',
    'chart-tooltip-row',
    'chart-tooltip-label',
    'chart-tooltip-value',
    'chart-table',
    'chart-state',
  ],
  axes: {
    // What a key and a series look like: a line with a shape, or a swatch.
    mark: ['line', 'area', 'bar', 'point'],
  },
  // `struck`: a series that people have hidden. `loading`: the old picture, while the new one is on its way.
  states: ['hover', 'active', 'focus', 'loading', 'struck', 'dragging'],
  attributes: {
    // Which way the crosshair, a line of the grid, a threshold or an axis goes.
    axis: ['x', 'y'],
    // The line of the grid at zero.
    zero: [],
    // A crosshair as wide as a bar, or an axis with names and not with numbers.
    band: [],
    // The first and last label of an axis stand inside the plot.
    edge: ['start', 'end'],
    // Another series has the pointer in the legend, or is the one that the keys chose.
    dimmed: [],
    color: ['*'],
    legend: ['top', 'bottom', 'none'],
    status: ['ready', 'loading', 'empty', 'error'],
    fill: [],
    // The page is read from right to left.
    mirrored: [],
    // Of a threshold.
    tone: ['neutral', 'success', 'warning', 'danger'],
  },
  optional: ['axis', 'zero', 'band', 'edge', 'dimmed', 'legend', 'status', 'fill', 'color', 'mirrored', 'tone'],
  // The same everywhere: `structure.css` says where they stand.
  structural: [
    'chart-size',
    'chart-view',
    'chart-marks',
    'chart-grid',
    'chart-lines',
    'chart-tools',
    'chart-body',
    'chart-dot',
    'chart-table',
    'chart-state',
  ],
} as const;
