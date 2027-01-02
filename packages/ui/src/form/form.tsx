'use client';

import { Form as BaseForm } from '@base-ui/react/form';
import * as React from 'react';
import { flushSync } from 'react-dom';
import { FormErrorsContext } from './form-errors-context';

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
  /**
   * Every control goes back to its `defaultValue` by itself. A value that the app holds stays, unless the control has a
   * `defaultValue` too: put it back here.
   */
  onReset?: React.FormEventHandler<HTMLFormElement>;
  /**
   * Messages from the server, by the `name` of the `Field`. Each goes away when its field changes, and all of them when
   * people send again or reset the form. So give a new object for each answer of the server.
   */
  errors?: React.ComponentProps<typeof BaseForm>['errors'];
  /** When to check: at submit and after that on every change (default), when leaving a field, or on every change. */
  validationMode?: React.ComponentProps<typeof BaseForm>['validationMode'];
}

/** Fields that are sent together. Without it, `validate` and `required` of a `Field` show messages but stop nothing. */
export function Form({ errors, onReset, onFormSubmit, ...props }: FormProps): React.ReactElement {
  const [answer, setAnswer] = React.useState({ errors, isOld: false });
  if (answer.errors !== errors) setAnswer({ errors, isOld: false });
  const nativeForm = React.useRef<HTMLFormElement>(null);
  return (
    <FormErrorsContext value={errors}>
      <BaseForm
        {...props}
        ref={nativeForm}
        onFormSubmit={
          onFormSubmit &&
          ((values, details) => {
            const sent = { ...values };
            for (const control of Array.from(nativeForm.current?.elements ?? [])) {
              if (
                !(control instanceof HTMLInputElement) ||
                control.type !== 'file' ||
                !control.name ||
                control.matches(':disabled')
              )
                continue;
              const files = Array.from(control.files ?? []);
              Object.defineProperty(sent, control.name, {
                value: control.multiple ? files : (files[0] ?? null),
                enumerable: true,
                configurable: true,
                writable: true,
              });
            }
            onFormSubmit(sent, details);
          })
        }
        errors={answer.isOld ? undefined : errors}
        data-slot="form"
        // React also brings the events of a form in a dialog that was opened from this one.
        render={({ onSubmit, ...formProps }) => (
          <form
            {...formProps}
            onSubmit={(event) => {
              if (event.target !== event.currentTarget) return;
              // Base UI would not send a form that still has a message, also when people can change nothing about it.
              if (errors) flushSync(() => setAnswer({ errors, isOld: true }));
              onSubmit?.(event);
            }}
            onReset={(event) => {
              if (event.target !== event.currentTarget) return;
              onReset?.(event);
              if (!event.defaultPrevented) setAnswer({ errors, isOld: true });
            }}
          />
        )}
      />
    </FormErrorsContext>
  );
}
