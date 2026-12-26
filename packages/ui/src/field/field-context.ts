import * as React from 'react';

/**
 * Where a control lives decides its look, so every field component supports all three.
 * `form` has its own frame. `cell` has none and fills its parent, for grids and property lists. `chip` is a small pill
 * for filter bars and token lists.
 */
export type FieldAppearance = 'cell' | 'chip' | 'form';
export type FieldOrientation = 'horizontal' | 'vertical';

export interface FieldContextValue {
  appearance: FieldAppearance;
  required: boolean;
  disabled: boolean;
  /** Called by controls that are a button: a click on the label must focus them, not press them. */
  registerButtonControl: () => () => void;
}

export const FieldContext: React.Context<FieldContextValue | null> = React.createContext<FieldContextValue | null>(
  null,
);

/** Set by containers such as `FormSection`. */
export const FieldOrientationContext: React.Context<FieldOrientation> =
  React.createContext<FieldOrientation>('vertical');
