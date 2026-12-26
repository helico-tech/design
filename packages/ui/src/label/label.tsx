'use client';

import type * as React from 'react';
import { useDisabled } from '../core/disabled-context';
import { useDesign } from '../design/provider';

export interface LabelProps extends React.ComponentProps<'label'> {
  /** The `id` of the control. A click on the label focuses or presses it. */
  htmlFor: string;
  /** Shows the mark. The control needs `required` too. */
  required?: boolean;
  /** Says that the field may stay empty, in a form where most fields may not. */
  optional?: boolean;
  disabled?: boolean;
}

/** The name of a control that has no `Field` around it, for example in a toolbar or a table. */
export function Label({
  children,
  required = false,
  optional = false,
  disabled,
  ...props
}: LabelProps): React.ReactElement {
  const { strings } = useDesign();
  return (
    <label {...props} data-slot="label" data-disabled={useDisabled(disabled) ? '' : undefined}>
      {children}
      {required ? (
        <span data-slot="label-required" aria-hidden="true">
          *
        </span>
      ) : null}
      {optional ? (
        <>
          {/* A space that is text: without it a screen reader says one long word. */}{' '}
          <span data-slot="label-optional">{strings.optional}</span>
        </>
      ) : null}
    </label>
  );
}
