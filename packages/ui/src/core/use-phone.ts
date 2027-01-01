import * as React from 'react';

/** The width of a phone, also on its side in a split window. Of the window, for what lies on the window. */
const phone = '(max-width: 40rem)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(phone);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** `false` on a server. Only for what CSS cannot do, such as another component. */
export const usePhone = (): boolean =>
  React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(phone).matches,
    () => false,
  );
