'use client';

import * as React from 'react';
import { useDesign } from '../design/provider';
import { FieldOrientationContext } from '../field/field-context';
import type { formSectionSpec } from './form-section.spec';

export interface FormSectionProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  title: string;
  description?: React.ReactNode;
  /** `Field`s. The design decides whether labels stand beside or above the controls. */
  children: React.ReactNode;
  /** `columns` puts short fields beside each other where there is room, with the labels above them. */
  layout?: (typeof formSectionSpec.axes.layout)[number];
  /** Actions for this section only, for example "Save". */
  footer?: React.ReactNode;
}

/** Fields about one subject. A grouped box with rows on a Mac, a card with stacked fields on the web. */
export function FormSection({
  title,
  description,
  layout = 'rows',
  children,
  footer,
  ...props
}: FormSectionProps): React.ReactElement {
  const { design } = useDesign();
  const titleId = React.useId();
  return (
    <section aria-labelledby={titleId} {...props} data-slot="form-section" data-layout={layout}>
      <div data-slot="form-section-header">
        <h2 id={titleId} data-slot="form-section-title">
          {title}
        </h2>
        {description ? <div data-slot="form-section-description">{description}</div> : null}
      </div>
      <div data-slot="form-section-body">
        <FieldOrientationContext
          value={layout === 'columns' ? 'vertical' : design.options.formSection.fieldOrientation}
        >
          {children}
        </FieldOrientationContext>
      </div>
      {footer ? <div data-slot="form-section-footer">{footer}</div> : null}
    </section>
  );
}
