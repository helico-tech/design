'use client';

import * as React from 'react';
import { Collapsible, type CollapsibleProps } from '../collapsible/collapsible';
import { hasContent } from '../core/has-content';
import { ScrollPart } from '../core/scroll-part';
import { useDesign } from '../design/provider';
import { Field, type FieldProps } from '../field/field';
import type { inspectorSpec } from './inspector.spec';

export interface InspectorProps extends Omit<React.ComponentProps<'aside'>, 'title'> {
  /** Heading of the properties pane. */
  title: React.ReactNode;
  /** Replaces the groups when there is no selection. */
  empty?: React.ReactNode;
  columns?: (typeof inspectorSpec.axes.columns)[number];
  density?: (typeof inspectorSpec.axes.density)[number];
}

/** The properties of what people selected, in groups that fold, beside the page. */
export function Inspector({
  title,
  empty,
  columns = 'one',
  density = 'compact',
  children,
  ...props
}: InspectorProps): React.ReactElement {
  const titleId = React.useId();
  const isEmpty = hasContent(empty);
  return (
    <aside
      {...props}
      aria-labelledby={props['aria-labelledby'] ?? (props['aria-label'] ? undefined : titleId)}
      data-slot="inspector"
      data-columns={columns}
      data-density={density}
      data-empty={isEmpty ? '' : undefined}
    >
      <h2 id={titleId} data-slot="inspector-title">
        {title}
      </h2>
      <ScrollPart slot="inspector-body">
        {isEmpty ? <div data-slot="inspector-empty">{empty}</div> : children}
      </ScrollPart>
    </aside>
  );
}

export type InspectorSectionProps = CollapsibleProps;

/** A foldable group of related properties. */
export function InspectorSection({ level = 3, ...props }: InspectorSectionProps): React.ReactElement {
  return (
    <section data-slot="inspector-section">
      <Collapsible {...props} level={level} />
    </section>
  );
}

export interface PropertyRowProps extends Omit<FieldProps, 'orientation'> {
  /** The selection has more than one value. The control still needs its own value. */
  mixed?: boolean;
}

/** One control with its label beside it and the mixed state connected as a description. */
export function PropertyRow({ mixed, description, ...props }: PropertyRowProps): React.ReactElement {
  const { strings } = useDesign();
  return (
    <div data-slot="inspector-property" data-mixed={mixed ? '' : undefined}>
      <Field
        {...props}
        orientation="horizontal"
        description={
          mixed ? (
            <>
              <span data-slot="inspector-mixed">{strings.mixed}</span>
              {description ? <> {description}</> : null}
            </>
          ) : (
            description
          )
        }
      />
    </div>
  );
}
