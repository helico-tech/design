'use client';

import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import { Icon } from '../icons/icon';
import {
  type FieldAppearance,
  FieldAppearanceContext,
  FieldContext,
  type FieldControl,
  type FieldOrientation,
  FieldOrientationContext,
} from './field-context';

export type { FieldAppearance, FieldOrientation } from './field-context';

export interface FieldProps extends Omit<React.ComponentProps<typeof BaseField.Root>, 'children' | 'render'> {
  /** The name of the control. Always required, and always given to screen readers. */
  label: React.ReactNode;
  /**
   * One control: `TextField`, `Select` and so on. A `Popover` or `Dialog` with controls of its own goes beside the field:
   * Base UI gives everything inside it the name of this field, also through a portal.
   */
  children: React.ReactNode;
  /** Help that stays visible. */
  description?: React.ReactNode;
  /** Says what is wrong and how to repair it. Marks the control as invalid. */
  error?: React.ReactNode;
  /** Shows a mark and makes the control required. */
  required?: boolean;
  /** Leave it out to follow the container, for example a `FormSection`. */
  orientation?: FieldOrientation;
  /** Leave it out to follow the container. Every value but `form` hides the label from view. */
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
  appearance: ownAppearance,
  name: ownName,
  invalid,
  disabled: ownDisabled,
  validate,
  ...props
}: FieldProps): React.ReactElement {
  const containerOrientation = React.useContext(FieldOrientationContext);
  const containerAppearance = React.useContext(FieldAppearanceContext);
  const appearance = ownAppearance ?? containerAppearance;
  const disabled = useDisabled(ownDisabled);
  const [controls, setControls] = React.useState<readonly FieldControl[]>([]);
  const registerControl = React.useCallback((one: FieldControl) => {
    setControls((all) => [...all, one]);
    return () => setControls((all) => all.filter((other) => other !== one));
  }, []);
  const { kind: control = 'text', missing, isSent = true, readValue } = controls[0] ?? {};
  const name = typeof label === 'string' ? label : undefined;
  const labelId = React.useId();
  const descriptionId = React.useId();
  const errorId = React.useId();
  const describedBy = [description ? descriptionId : '', errorId].filter(Boolean).join(' ');
  const wrong = invalid ?? (error ? true : undefined);
  const context = React.useMemo(
    () => ({
      appearance,
      required,
      disabled,
      name,
      registerControl,
      formName: ownName,
      labelId,
      describedBy,
      invalid: wrong,
    }),
    [appearance, required, disabled, name, registerControl, ownName, labelId, describedBy, wrong],
  );
  const labelAsText = control === 'button' || control === 'group';

  return (
    <FieldContext value={context}>
      <BaseField.Root
        {...props}
        name={isSent ? ownName : undefined}
        disabled={disabled}
        invalid={wrong}
        validate={validate && ((value, all) => validate(readValue ? readValue() : value, all))}
        data-slot="field"
        data-orientation={orientation ?? containerOrientation}
        data-appearance={appearance}
        data-control={control}
      >
        <BaseField.Label
          id={labelId}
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
          <BaseField.Description id={descriptionId} data-slot="field-description" render={<div />}>
            {description}
          </BaseField.Description>
        ) : null}
        <BaseField.Error
          id={errorId}
          data-slot="field-error"
          match={error ? true : undefined}
          render={({ children: message, ...errorProps }) => (
            <div {...errorProps}>
              <Icon name="danger" />
              <span data-slot="field-error-text">
                <BaseField.Validity>
                  {({ validity }) => (!error && missing && validity.valueMissing ? missing : message)}
                </BaseField.Validity>
              </span>
            </div>
          )}
          // Children that are there but undefined would hide the messages of `validate` and the browser.
          {...(error ? { children: error } : undefined)}
        />
      </BaseField.Root>
    </FieldContext>
  );
}
