import * as React from 'react';
import type { FieldFrameProps } from './field-frame';

/** What the frame of an `InputGroup` must know of the field in it. */
export type GroupedField = Pick<FieldFrameProps, 'data-look' | 'disabled' | 'input' | 'invalid' | 'kind' | 'readOnly'>;

export interface InputGroupContextValue {
  /** The field tells what it is, and `null` when it goes away. */
  report: (field: GroupedField | null) => void;
  /** The ids of the words beside it. */
  describedBy: string;
}

/** For the one field of a group. `null` in its addons, where a field has a frame of its own. */
export const InputGroupContext: React.Context<InputGroupContextValue | null> =
  React.createContext<InputGroupContextValue | null>(null);

/** Joins the ids of what describes a field: its own, and the words of the `InputGroup` around it. */
export function useDescribedBy(...own: readonly (string | false | undefined)[]): string | undefined {
  const group = React.useContext(InputGroupContext);
  return [...own, group?.describedBy].filter(Boolean).join(' ') || undefined;
}
