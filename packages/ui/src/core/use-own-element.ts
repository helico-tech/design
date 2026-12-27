import * as React from 'react';

/** The element as state, for hooks that measure it, while `ref` of the app gets it too. */
export function useOwnElement<Part extends HTMLElement>(
  ref: React.Ref<Part> | undefined,
): [element: Part | null, setElement: React.RefCallback<Part>] {
  const [element, setElement] = React.useState<Part | null>(null);
  const elementRef = React.useRef<Part>(null);
  const setBoth = React.useCallback((next: Part | null) => {
    elementRef.current = next;
    setElement(next);
  }, []);
  // Not from the state: that comes after the first effects of the app, which read this ref.
  React.useImperativeHandle(ref, () => elementRef.current!, []);
  return [element, setBoth];
}
