import * as React from 'react';

/** A list is made again for every change, so two of them are the same when the same things are in them. */
const isSame = (a: unknown, b: unknown): boolean =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((one, index) => Object.is(one, b[index]))
    : Object.is(a, b);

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
    if (!isSame(next, value)) onChange?.(next);
  };
  return [value, setValue];
}

/**
 * `useControlled` for a control in a form. The third function is for the reset of that form, and gives the control its
 * default again. A parent that owns the value and gave no default gets no call, because nobody knows what the first value
 * was: it can listen to `onReset` of the form. `empty` is the value without a default.
 */
export function useFormValue<Value>(
  controlled: Value | undefined,
  defaultValue: Value | undefined,
  empty: Value,
  onChange?: (value: Value) => void,
): [Value, (value: Value) => void, () => void] {
  const start = defaultValue ?? empty;
  const [value, setValue] = useControlled(controlled, start, onChange);
  const reset = (): void => {
    if (controlled === undefined || defaultValue !== undefined) setValue(start);
  };
  return [value, setValue, reset];
}
