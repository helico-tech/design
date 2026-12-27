import type * as React from 'react';
import { foldText, matchWords, type TextRange, wordsOf } from '../core/match';

export interface HighlightProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  /** The whole text. */
  text: string;
  /** What people searched for. All its words are marked, also with other capitals and signs: "krak" in "Kråkvik". */
  query?: string;
  /** Places from a search on a server, as `[start, end]` in letters of the text. In place of `query`. */
  ranges?: readonly TextRange[];
}

/** The ranges without overlap, in order and inside the text. */
function tidy(ranges: readonly TextRange[], length: number): readonly TextRange[] {
  const result: [number, number][] = [];
  for (const [start, end] of ranges.toSorted((a, b) => a[0] - b[0])) {
    const last = result.at(-1);
    const from = Math.max(start, last?.[1] ?? 0);
    const to = Math.min(end, length);
    if (to > from) result.push([from, to]);
  }
  return result;
}

/**
 * Shows in a text what people searched for. The marks change no width, and stand in one line of text: where it is cut off,
 * the dots come as without them.
 */
export function Highlight({ text, query = '', ranges, ...props }: HighlightProps): React.ReactElement {
  const words = ranges ? [] : wordsOf(query);
  const found = ranges
    ? tidy(ranges, text.length)
    : words.length > 0
      ? (matchWords(foldText(text), words)?.ranges ?? [])
      : [];
  const parts: React.ReactNode[] = [];
  let place = 0;
  for (const [start, end] of found) {
    if (start > place) parts.push(text.slice(place, start));
    parts.push(
      <mark key={start} data-slot="highlight-mark">
        {text.slice(start, end)}
      </mark>,
    );
    place = end;
  }
  if (place < text.length) parts.push(text.slice(place));
  return (
    <span {...props} data-slot="highlight">
      {parts}
    </span>
  );
}
