import type * as React from 'react';

/** One thing to choose, in every component with `items`. */
export interface ChoiceOption<Value extends string = string> {
  value: Value;
  /** Always there: it is the name of the option, also where only the icon shows. */
  label: string;
  description?: React.ReactNode;
  /** An icon, or a small picture on a card. Only decoration: the label says the same. */
  icon?: React.ReactNode;
  disabled?: boolean;
}
