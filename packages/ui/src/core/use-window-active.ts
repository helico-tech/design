import * as React from 'react';

function subscribe(onChange: () => void): () => void {
  // On blur, `document.hasFocus()` is only right after the event: it stays true when focus moves into our own iframe.
  const onBlur = (): void => {
    setTimeout(onChange, 0);
  };
  window.addEventListener('focus', onChange);
  window.addEventListener('blur', onBlur);
  return () => {
    window.removeEventListener('focus', onChange);
    window.removeEventListener('blur', onBlur);
  };
}

/** False while another window or application has the keyboard. */
export function useWindowActive(): boolean {
  return React.useSyncExternalStore(
    subscribe,
    () => document.hasFocus(),
    () => true,
  );
}
