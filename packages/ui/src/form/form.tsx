'use client';

import { Form as BaseForm } from '@base-ui/react/form';
import type * as React from 'react';

export interface FormProps extends Omit<
  React.ComponentProps<typeof BaseForm>,
  'actionsRef' | 'className' | 'render' | 'style'
> {
  /** `FormSection`s or `Field`s, and a `Button type="submit"`. */
  children: React.ReactNode;
  /**
   * Runs when every field is right. A field that is not right stops it, shows its message and gets the focus. Use
   * `onFormSubmit` to get the values instead of the event.
   */
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  /** Messages from the server, by the `name` of the `Field`. */
  errors?: React.ComponentProps<typeof BaseForm>['errors'];
  /** When to check: at submit and after that on every change (default), when leaving a field, or on every change. */
  validationMode?: React.ComponentProps<typeof BaseForm>['validationMode'];
}

/** Fields that are sent together. Without it, `validate` and `required` of a `Field` show messages but stop nothing. */
export function Form(props: FormProps): React.ReactElement {
  return <BaseForm {...props} data-slot="form" />;
}
