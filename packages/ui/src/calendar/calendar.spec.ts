export const calendarSpec = {
  name: 'calendar',
  // The title and the two arrows are a `Button` and two `IconButton`s.
  slots: [
    'calendar',
    // One page of it. Two stand side by side with `months={2}`.
    'calendar-month',
    'calendar-header',
    'calendar-grid',
    'calendar-weekday',
    // The number of a week, at the start of its row.
    'calendar-week',
    // The place of a day. The ground of a range runs through it, from one edge to the other.
    'calendar-cell',
    'calendar-day',
    'calendar-mark',
  ],
  axes: {},
  states: ['hover', 'active', 'focus', 'selected', 'disabled'],
  attributes: {
    // What one cell is. On the grid, because the title goes to months and years.
    unit: ['day', 'month', 'quarter', 'year'],
    // On a cell. `only` is a range of one day. Also while people still choose the last day, without `data-selected`.
    range: ['start', 'middle', 'end', 'only'],
    // On a day.
    today: [],
  },
  optional: ['unit'],
} as const;
