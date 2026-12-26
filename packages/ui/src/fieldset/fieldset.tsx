'use client';

import { Fieldset as BaseFieldset } from '@base-ui/react/fieldset';
import * as React from 'react';
import { DisabledContext, useDisabled } from '../core/disabled-context';
import { FieldAppearanceContext } from '../field/field-context';
import { Icon } from '../icons/icon';
import { FieldsetContext } from './fieldset-context';
import type { fieldsetSpec } from './fieldset.spec';

export interface FieldsetProps extends Omit<React.ComponentProps<typeof BaseFieldset.Root>, 'render'> {
  /** What the controls have in common. Also the name of a `RadioGroup` or `CheckboxGroup` in it without a `Field`. */
  legend: React.ReactNode;
  description?: React.ReactNode;
  /** About the group as a whole. A mistake in one field belongs to that field. */
  error?: React.ReactNode;
  /** Disables every control and button in it. */
  disabled?: boolean;
  /**
   * `joined` draws one box around fields that belong together, such as the parts of an address. The labels are then only for
   * screen readers, so give each field a `placeholder`.
   */
  layout?: (typeof fieldsetSpec.axes.layout)[number];
}

/** A few controls that answer one question. For the parts of a settings page use `FormSection`. */
export function Fieldset({
  legend,
  description,
  error,
  disabled: ownDisabled,
  layout = 'stacked',
  children,
  'aria-describedby': describedBy,
  ...props
}: FieldsetProps): React.ReactElement {
  const disabled = useDisabled(ownDisabled);
  const legendId = React.useId();
  const descriptionId = React.useId();
  const errorId = React.useId();
  const containerAppearance = React.useContext(FieldAppearanceContext);
  const descriptions = [describedBy, description ? descriptionId : undefined, error ? errorId : undefined];
  return (
    <BaseFieldset.Root
      {...props}
      // Not with `disabled` of Base UI: it also tells the fields of a dialog that is opened from in here, and nothing can
      // take that back. Our own context ends at a layer.
      render={<fieldset disabled={disabled} />}
      data-disabled={disabled ? '' : undefined}
      aria-describedby={descriptions.filter(Boolean).join(' ') || undefined}
      data-slot="fieldset"
      data-layout={layout}
      data-invalid={error ? '' : undefined}
    >
      <BaseFieldset.Legend id={legendId} data-slot="fieldset-legend">
        {legend}
      </BaseFieldset.Legend>
      {description ? (
        <div id={descriptionId} data-slot="fieldset-description">
          {description}
        </div>
      ) : null}
      <div data-slot="fieldset-body">
        <DisabledContext value={disabled}>
          <FieldsetContext value={legendId}>
            <FieldAppearanceContext value={layout === 'joined' ? 'cell' : containerAppearance}>
              {children}
            </FieldAppearanceContext>
          </FieldsetContext>
        </DisabledContext>
      </div>
      {error ? (
        <div id={errorId} data-slot="fieldset-error" role="alert">
          <Icon name="danger" />
          <span data-slot="fieldset-error-text">{error}</span>
        </div>
      ) : null}
    </BaseFieldset.Root>
  );
}
