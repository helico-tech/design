export interface TimeBufferView {
  times: Float64Array;
  /** By the id of the series. `NaN` where nothing came. */
  values: Readonly<Record<string, Float64Array>>;
}

/** Values that keep coming. It lives outside React: make it once, and give it to a `TimeSeriesChart`. */
export interface TimeBuffer {
  /** `time` goes up. A series that is not in `values` has a gap there. */
  append: (time: number, values: Readonly<Record<string, number | null>>) => void;
  /** The same object until something is added. */
  snapshot: () => TimeBufferView;
  subscribe: (listener: () => void) => () => void;
}

export interface TimeBufferOptions {
  /** The ids of the series. */
  series: readonly string[];
  /** How many times it keeps. The oldest go. */
  capacity: number;
}

/**
 * Memory for a stream. It adds in the same place and makes no new arrays for each value. When it is full it goes on in new
 * ones, so a picture that somebody still draws does not change under them.
 */
export function createTimeBuffer({ series, capacity }: TimeBufferOptions): TimeBuffer {
  const room = Math.max(1, Math.floor(capacity));
  const make = (): Float64Array => new Float64Array(room * 2).fill(Number.NaN);
  let times = make();
  let columns = series.map(make);
  let end = 0;
  let view: TimeBufferView | null = null;
  const listeners = new Set<() => void>();
  return {
    append(time, values) {
      if (end === room * 2) {
        const keep = (old: Float64Array): Float64Array => {
          const next = make();
          next.set(old.subarray(end - room + 1, end));
          return next;
        };
        times = keep(times);
        columns = columns.map(keep);
        end = room - 1;
      }
      times[end] = time;
      for (const [index, id] of series.entries()) columns[index]![end] = values[id] ?? Number.NaN;
      end += 1;
      view = null;
      for (const listener of listeners) listener();
    },
    snapshot() {
      const start = Math.max(0, end - room);
      view ??= {
        times: times.subarray(start, end),
        values: Object.fromEntries(series.map((id, index) => [id, columns[index]!.subarray(start, end)])),
      };
      return view;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
