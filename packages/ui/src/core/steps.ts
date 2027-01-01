export interface Step {
  /** Stable value used by `current` and `onStepChange`. */
  id: string;
  label: string;
  /** A destination instead of a button. */
  href?: string;
  /** Can be opened with a button if `onStepChange` is set. Other steps are text. */
  interactive?: boolean;
  disabled?: boolean;
  complete?: boolean;
  invalid?: boolean;
}
