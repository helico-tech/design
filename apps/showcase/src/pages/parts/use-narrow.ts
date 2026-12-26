import * as React from 'react';

const phone = '(width < 480px)';

function subscribe(onChange: () => void): () => void {
  const query = matchMedia(phone);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** On a phone some words go to another place, or are left out. */
export const useNarrow = (): boolean => React.useSyncExternalStore(subscribe, () => matchMedia(phone).matches);
