import * as React from 'react';

/**
 * Where a control lives decides its look, so every field component supports all four.
 * `form` has its own frame. `cell` has none and fills its parent, for grids and property lists. `chip` is a small pill
 * for filter bars and token lists. `plain` has no edge at rest, for a title or a comment that people edit in place.
 */
export type FieldAppearance = 'cell' | 'chip' | 'form' | 'plain';
/**
 * What a `Field` must know of its control. A click on the label presses a `checkbox` and a `switch`, focuses a `button`
 * without pressing it, and does nothing to a `group`, where each option has a label of its own.
 */
export type ControlKind = 'button' | 'checkbox' | 'group' | 'switch' | 'text';
export type FieldOrientation = 'horizontal' | 'vertical';

export interface FieldControl {
  kind: ControlKind;
  /** In place of the message of the browser when it is required and empty. */
  missing: string | undefined;
  /** `false` for what never goes along with a form, also when the `Field` has a name. */
  isSent: boolean;
  readValue?: () => unknown;
}

export interface FieldContextValue {
  appearance: FieldAppearance;
  required: boolean;
  disabled: boolean;
  /** The name, when it is plain text. A control with two parts gives each a name of its own with it. */
  name: string | undefined;
  /** Called by every control but the text fields. Returns the function that takes it back. */
  registerControl: (control: FieldControl) => () => void;
  formName?: string;
  labelId?: string;
  describedBy?: string;
  invalid?: boolean;
}

export const FieldContext: React.Context<FieldContextValue | null> = React.createContext<FieldContextValue | null>(
  null,
);

/** For a control that may stand in a `Field`. */
export function useFieldControl(
  kind: ControlKind,
  missing?: string,
  isSent = true,
  readValue?: () => unknown,
): FieldContextValue | null {
  const field = React.useContext(FieldContext);
  const register = field?.registerControl;
  const read = React.useEffectEvent(() => readValue?.());
  const customValue = readValue !== undefined;
  React.useLayoutEffect(
    () => register?.({ kind, missing, isSent, readValue: customValue ? () => read() : undefined }),
    [register, kind, missing, isSent, customValue],
  );
  return field;
}

/** Set by containers such as `FormSection`. */
export const FieldOrientationContext: React.Context<FieldOrientation> =
  React.createContext<FieldOrientation>('vertical');

/** Set by a joined `Fieldset`: its box is the frame of all its controls. */
export const FieldAppearanceContext: React.Context<FieldAppearance> = React.createContext<FieldAppearance>('form');
