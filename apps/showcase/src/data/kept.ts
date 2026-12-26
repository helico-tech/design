import * as React from 'react';

const nameOf = (name: string): string => `veldhaven:${name}`;

/**
 * What people change stays for as long as the tab is open: after a reload, and after a visit to another app. Another tab
 * starts with the example again. A browser may refuse to keep anything, and then it lives as long as the page.
 */
export function readKept<Value>(name: string, start: Value): Value {
  try {
    const text = sessionStorage.getItem(nameOf(name));
    return text === null ? start : (JSON.parse(text) as Value);
  } catch {
    return start;
  }
}

export function writeKept(name: string, value: unknown): void {
  try {
    sessionStorage.setItem(nameOf(name), JSON.stringify(value));
  } catch {
    // Nothing to do: the page itself still knows it.
  }
}

/** `useState` that is kept. Two parts of the page must not use the same name. */
export function useKept<Value>(name: string, start: Value): [Value, React.Dispatch<React.SetStateAction<Value>>] {
  const [value, setValue] = React.useState(() => readKept(name, start));
  React.useEffect(() => writeKept(name, value), [name, value]);
  return [value, setValue];
}
