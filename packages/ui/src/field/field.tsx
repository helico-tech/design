'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { Icon } from '../icons/icon';
import { type FieldAppearance, FieldContext, type FieldOrientation, FieldOrientationContext } from './field-context';

export type { FieldAppearance, FieldOrientation } from './field-context';

export interface FieldProps extends Omit<React.ComponentProps<typeof BaseField.Root>, 'children' | 'render'> {
  /** The name of the control. Always required, and always given to screen readers. */
  label: React.ReactNode;
  /** One control: `TextField`, `Select` and so on. */
  children: React.ReactNode;
  /** Help that stays visible. */
  description?: React.ReactNode;
  /** Says what is wrong and how to repair it. Marks the control as invalid. */
  error?: React.ReactNode;
  /** Shows a mark and makes the control required. */
  required?: boolean;
  /** Leave it out to follow the container, for example a `FormSection`. */
  orientation?: FieldOrientation;
  /** `cell` and `chip` hide the label from view. */
  appearance?: FieldAppearance;
}

/**
 * Connects a control with its label, help and error. Without `error`, messages from `validate` and from the browser's
 * own checks appear in the same place. They stop a submit only inside `Form`: a plain `<form>` does not know them.
 */
export function Field({
  label,
  children,
  description,
  error,
  required = false,
  orientation,
  appearance = 'form',
  invalid,
  disabled = false,
  ...props
}: FieldProps): React.ReactElement {
  const containerOrientation = React.useContext(FieldOrientationContext);
  const [buttonControls, setButtonControls] = React.useState(0);
  const registerButtonControl = React.useCallback(() => {
    setButtonControls((count) => count + 1);
    return () => setButtonControls((count) => count - 1);
  }, []);
  const context = React.useMemo(
    () => ({ appearance, required, disabled, registerButtonControl }),
    [appearance, required, disabled, registerButtonControl],
  );
  const labelAsText = buttonControls > 0;

  return (
    <FieldContext value={context}>
      <BaseField.Root
        {...props}
        disabled={disabled}
        invalid={invalid ?? (error ? true : undefined)}
        data-slot="field"
        data-orientation={orientation ?? containerOrientation}
        data-appearance={appearance}
      >
        <BaseField.Label
          data-slot="field-label"
          nativeLabel={!labelAsText}
          render={labelAsText ? <div /> : undefined}
          data-visually-hidden={appearance === 'form' ? undefined : ''}
        >
          {label}
          {required ? (
            <span data-slot="field-required" aria-hidden="true">
              *
            </span>
          ) : null}
        </BaseField.Label>
        <div data-slot="field-control">{children}</div>
        {description ? (
          <BaseField.Description data-slot="field-description" render={<div />}>
            {description}
          </BaseField.Description>
        ) : null}
        <BaseField.Error
          data-slot="field-error"
          match={error ? true : undefined}
          render={({ children: message, ...errorProps }) => (
            <div {...errorProps}>
              <Icon name="danger" />
              <span data-slot="field-error-text">{message}</span>
            </div>
          )}
          // Children that are there but undefined would hide the messages of `validate` and the browser.
          {...(error ? { children: error } : undefined)}
        />
      </BaseField.Root>
    </FieldContext>
  );
}
