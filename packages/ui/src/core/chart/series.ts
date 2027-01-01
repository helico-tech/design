import { type CategoryName, categoryNames } from '../../design/tokens';

/** A category, or a status when the data means good or bad, such as errors. `structure.css` knows all of them. */
export type SeriesColor = CategoryName | 'danger' | 'info' | 'success' | 'warning';

/** More than six lines nobody can tell apart. Gray is for "Other". */
export const maxSeries = 6;

/** By its place in the whole list, also when others are hidden: a series that people know keeps its colour. */
export const seriesColorOf = (index: number, own?: SeriesColor): SeriesColor =>
  own ?? (index < maxSeries ? categoryNames[index]! : 'gray');
