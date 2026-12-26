import { Field as BaseField } from '@base-ui/react/field';
import * as React from 'react';
import { FieldContext } from '../field/field-context';

/**
 * Around one box, dot or switch and its own words. In a `Field`, Base UI gives every hidden input the id that the label of
 * the `Field` points to, unless a `Field.Item` stands between them. Outside a `Field` that same part throws.
 */
export function ChoiceRow({ children, ...props }: React.ComponentProps<'div'>): React.ReactElement {
  const inField = React.useContext(FieldContext) !== null;
  return inField ? <BaseField.Item {...props}>{children}</BaseField.Item> : <div {...props}>{children}</div>;
}

export interface ChoiceIds {
  /** For the element with the role. Base UI puts the `id` on its hidden input, which is what a label needs. */
  control: { id: string; 'aria-labelledby': string | undefined; 'aria-describedby': string | undefined };
  label: { id: string; htmlFor: string };
  description: { id: string };
}

/** Ties a box, dot or switch to its own words, in and outside a `Field`. */
export function useChoiceIds(
  { id, 'aria-describedby': describedBy }: { id?: string; 'aria-describedby'?: string },
  has: { label: boolean; description: boolean },
): ChoiceIds {
  const base = React.useId();
  const [controlId, labelId, descriptionId] = [id ?? `${base}-control`, `${base}-label`, `${base}-description`];
  return {
    control: {
      id: controlId,
      'aria-labelledby': has.label ? labelId : undefined,
      'aria-describedby':
        [describedBy, has.description ? descriptionId : undefined].filter(Boolean).join(' ') || undefined,
    },
    label: { id: labelId, htmlFor: controlId },
    description: { id: descriptionId },
  };
}
