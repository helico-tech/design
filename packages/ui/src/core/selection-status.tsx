import type * as React from 'react';
import { useDesign } from '../design/provider';
import { countIds, type IdSet } from './id-set';
import { fill, numberFormatter, useLocale } from './locale';

/** How many are chosen, in the words of a `BulkActionBar`. `total` is how many there are, also on the server. */
export function useSelectionWords(selection: IdSet, total: number): { count: number; words: string } {
  const { strings } = useDesign();
  const locale = useLocale();
  const count = countIds(selection, total);
  const text = count >= total && count > 0 ? strings.selectedOfTotal : strings.selectedCount;
  return { count, words: fill(text, { count: numberFormatter(locale).format(count) }) };
}

/**
 * Says it to people who hear the page, and what is on its way. The element is always there, or its first words are not heard.
 * With `quiet` one chosen thing is not said: where the keys choose, that would be at every step.
 */
export function SelectionStatus({
  selection,
  total,
  loading,
  quiet = false,
}: {
  selection: IdSet;
  total: number;
  loading: boolean;
  quiet?: boolean;
}): React.ReactElement {
  const { strings } = useDesign();
  const { count, words } = useSelectionWords(selection, total);
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- An `output` belongs to a form.
    <span role="status" data-visually-hidden="status">
      {loading ? strings.loading : count > (quiet ? 1 : 0) ? words : null}
    </span>
  );
}
