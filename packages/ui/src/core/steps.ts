export interface Step {
  /** Stable value used by `current` and `onStepChange`. */
  id: string;
  label: string;
  /** A destination instead of a button. */
  href?: string;
  /** Can be opened with a button. Steps without a button or link are text. */
  interactive?: boolean;
  disabled?: boolean;
  complete?: boolean;
  invalid?: boolean;
}
