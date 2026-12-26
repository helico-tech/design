import * as React from 'react';

/** State that the parent may own. The value is the parent's when `controlled` is not undefined. */
export function useControlled<Value>(
  controlled: Value | undefined,
  defaultValue: Value,
  onChange?: (value: Value) => void,
): [Value, (value: Value) => void] {
  const [internal, setInternal] = React.useState(defaultValue);
  const value = controlled === undefined ? internal : controlled;
  const setValue = (next: Value): void => {
    if (controlled === undefined) setInternal(next);
    if (!Object.is(next, value)) onChange?.(next);
  };
  return [value, setValue];
}
