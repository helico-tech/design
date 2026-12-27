'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { Checkbox } from '../checkbox/checkbox';
import { useFocusAfterRemoval } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { foldText } from '../core/match';
import { useControlled } from '../core/use-controlled';
import { useHydrated } from '../core/use-hydrated';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { TextField } from '../text-field/text-field';

export interface FacetValue {
  value: string;
  label: string;
  /** How many things have it now. `null` while nobody knows. */
  count?: number | null;
}

export interface Facet {
  id: string;
  label: string;
  /**
   * In the order in which they show. The most frequent first is what people expect. Also those that people chose and that
   * nothing has now, with 0, or they cannot take their choice back here.
   */
  values: readonly FacetValue[];
  /** A field that looks in the labels. For more than about 20 values. */
  searchable?: boolean;
  /** The counts are of the question before. */
  loading?: boolean;
}

/** What people want of one facet, and what they do not want. Plain data that fits in the address. */
export interface FacetChoice {
  include?: readonly string[];
  exclude?: readonly string[];
}
export type FacetChoices = Readonly<Record<string, FacetChoice>>;

export interface FacetListProps extends Omit<React.ComponentProps<'div'>, 'children' | 'defaultValue'> {
  facets: readonly Facet[];
  value?: FacetChoices;
  defaultValue?: FacetChoices;
  onValueChange?: (value: FacetChoices) => void;
  /** So many values show before "Show more". Those that people chose or pressed always show. */
  shown?: number;
}

const none: FacetChoices = {};
const noValues: readonly string[] = [];
type Wish = 'exclude' | 'include';

/** Without a facet that asks for nothing, so that two choices that mean the same are the same. */
function withWish(choices: FacetChoices, facet: string, value: string, wish: Wish): FacetChoices {
  const { include = [], exclude = [] } = choices[facet] ?? {};
  const isOff = (wish === 'include' ? include : exclude).includes(value);
  const without = (list: readonly string[]): string[] => list.filter((one) => one !== value);
  const next = {
    include: wish === 'include' && !isOff ? [...include, value] : without(include),
    exclude: wish === 'exclude' && !isOff ? [...exclude, value] : without(exclude),
  };
  const { [facet]: _, ...others } = choices;
  if (next.include.length === 0 && next.exclude.length === 0) return others;
  return {
    ...others,
    [facet]: {
      ...(next.include.length > 0 ? { include: next.include } : {}),
      ...(next.exclude.length > 0 ? { exclude: next.exclude } : {}),
    },
  };
}

/**
 * The values that are in a list, with how many of each, to keep some or to leave some out. The keys = and - do the same on a
 * value. For filters that people build themselves use `FilterBar`.
 */
export function FacetList({
  facets,
  value: valueProp,
  defaultValue = none,
  onValueChange,
  shown = 8,
  ...props
}: FacetListProps): React.ReactElement {
  const [value, setValue] = useControlled(valueProp, defaultValue, onValueChange);
  return (
    <div {...props} data-slot="facet-list">
      {facets.map((facet) => (
        <FacetGroup
          key={facet.id}
          facet={facet}
          choice={value[facet.id] ?? {}}
          shown={shown}
          onWish={(one, wish) => setValue(withWish(value, facet.id, one, wish))}
        />
      ))}
    </div>
  );
}

function FacetGroup({
  facet: { label, values, searchable = false, loading = false },
  choice: { include = noValues, exclude = noValues },
  shown,
  onWish,
}: {
  facet: Facet;
  choice: FacetChoice;
  shown: number;
  onWish: (value: string, wish: Wish) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const id = React.useId();
  const [query, setQuery] = React.useState('');
  const [isLong, setLong] = React.useState(false);
  // A value does not go away under the pointer, or from the focus, when people take their choice back.
  const [pressed, setPressed] = React.useState<ReadonlySet<string>>(new Set());
  const wish = (value: string, how: Wish): void => {
    setPressed((before) => (before.has(value) ? before : new Set([...before, value])));
    onWish(value, how);
  };
  const words = foldText(query.trim()).folded;
  const found = words ? values.filter((one) => foldText(one.label).folded.includes(words)) : values;
  const visible = isLong
    ? found
    : found.filter(
        ({ value }, index) => index < shown || include.includes(value) || exclude.includes(value) || pressed.has(value),
      );
  const largest = values.reduce((most, { count }) => Math.max(most, count ?? 0), 1);
  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A `fieldset` is for a form.
      role="group"
      aria-labelledby={id}
      aria-busy={loading || undefined}
      data-slot="facet-list-group"
      data-loading={loading ? '' : undefined}
    >
      <h3 id={id} data-slot="facet-list-title">
        {label}
      </h3>
      {searchable ? (
        <TextField type="search" size="sm" aria-label={label} value={query} onValueChange={setQuery} />
      ) : null}
      {/* Safari forgets that a list without bullets is a list. */}
      <ul role="list" data-slot="facet-list-values">
        {visible.map((one) => (
          <FacetValueRow
            key={one.value}
            value={one}
            wish={exclude.includes(one.value) ? 'exclude' : include.includes(one.value) ? 'include' : undefined}
            largest={largest}
            onWish={(how) => wish(one.value, how)}
          />
        ))}
      </ul>
      {found.length === 0 ? (
        <div data-slot="facet-list-empty">
          {words ? fill(strings.noMatches, { text: query.trim() }) : strings.noRows}
        </div>
      ) : null}
      {found.length > (isLong ? shown : visible.length) ? (
        <Button size="sm" variant="ghost" aria-expanded={isLong} onClick={() => setLong(!isLong)}>
          {isLong ? strings.showLess : strings.expand}
        </Button>
      ) : null}
    </div>
  );
}

function FacetValueRow({
  value: { label, count },
  wish,
  largest,
  onWish,
}: {
  value: FacetValue;
  wish: Wish | undefined;
  /** The largest count of the group. */
  largest: number;
  onWish: (wish: Wish) => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const hydrated = useHydrated();
  const countId = React.useId();
  // The app can take a value away when it has the new counts, and people have just pressed it.
  const ref = useFocusAfterRemoval<HTMLLIElement>(undefined);
  const isOut = wish === 'exclude';
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The controls in it have the focus.
    <li
      ref={ref}
      data-slot="facet-list-value"
      data-selected={wish === 'include' ? '' : undefined}
      data-struck={isOut ? '' : undefined}
      data-disabled={count === 0 && !wish ? '' : undefined}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || (event.key !== '=' && event.key !== '-')) return;
        event.preventDefault();
        onWish(event.key === '=' ? 'include' : 'exclude');
      }}
    >
      <Checkbox
        size="sm"
        aria-describedby={typeof count === 'number' ? countId : undefined}
        checked={wish === 'include'}
        onCheckedChange={() => onWish('include')}
        label={<span data-slot="facet-list-label">{isOut ? <s>{label}</s> : label}</span>}
      />
      {count === undefined ? null : (
        <span id={countId} data-slot="facet-list-count">
          {count === null ? '–' : numberFormatter(locale).format(count)}
        </span>
      )}
      {typeof count === 'number' ? (
        <span
          data-slot="facet-list-bar"
          aria-hidden="true"
          // Not in the HTML of a server: a strict content policy blocks it there, and React does not repair that.
          style={hydrated ? { inlineSize: `${(count / largest) * 100}%` } : undefined}
        />
      ) : null}
      <span data-slot="facet-list-exclude">
        <IconButton
          size="xs"
          label={fill(strings.exclude, { name: label })}
          icon={<Icon name="exclude" />}
          pressed={isOut}
          onClick={() => onWish('exclude')}
        />
      </span>
    </li>
  );
}
