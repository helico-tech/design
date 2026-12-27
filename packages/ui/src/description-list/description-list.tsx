'use client';

import type * as React from 'react';
import { hasContent } from '../core/has-content';
import type { StatusProps } from '../core/status';
import { useDesign } from '../design/provider';
import type { descriptionListSpec } from './description-list.spec';

export interface DescriptionListItem extends StatusProps {
  label: string;
  /** Nothing becomes a dash, and people hear "No value". */
  value?: React.ReactNode;
  /** A small button for this value, such as "Change". */
  action?: React.ReactNode;
  /** Only when two labels are the same. */
  key?: string;
}

export interface DescriptionListProps extends Omit<React.ComponentProps<'dl'>, 'children'> {
  items: readonly DescriptionListItem[];
  /**
   * `rows` puts the value beside its label, `stacked` below it, for long values. `columns` is stacked, with as many beside
   * each other as fit.
   */
  layout?: (typeof descriptionListSpec.axes.layout)[number];
}

/** Facts about one thing: a label with its value. For the same facts about many things use `Table`. */
export function DescriptionList({ items, layout = 'rows', ...props }: DescriptionListProps): React.ReactElement {
  const { strings } = useDesign();
  return (
    <dl {...props} data-slot="description-list" data-layout={layout}>
      {items.map(({ label, value, action, tone = 'neutral', struck, key }) => {
        const isEmpty = !hasContent(value);
        return (
          <div
            key={key ?? label}
            data-slot="description-list-item"
            data-tone={tone}
            data-empty={isEmpty ? '' : undefined}
            data-struck={struck ? '' : undefined}
          >
            <dt data-slot="description-list-label">{label}</dt>
            <dd data-slot="description-list-value">
              {isEmpty ? (
                <>
                  <span aria-hidden="true">–</span>
                  <span data-visually-hidden="">{strings.noValue}</span>
                </>
              ) : struck ? (
                <s>{value}</s>
              ) : (
                value
              )}
              {struck ? (
                <>
                  {' '}
                  <span data-visually-hidden="">{struck}</span>
                </>
              ) : null}
            </dd>
            {hasContent(action) ? <dd data-slot="description-list-action">{action}</dd> : null}
          </div>
        );
      })}
    </dl>
  );
}
