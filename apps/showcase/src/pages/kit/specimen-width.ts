import { useSyncExternalStore } from 'react';

function subscribe(notify: () => void): () => void {
  window.addEventListener('resize', notify);
  return () => window.removeEventListener('resize', notify);
}

/** Keep a fixed specimen readable on a phone without narrowing the desktop example. */
export function useSpecimenWidth(width: 320 | 480): 200 | 240 | 320 | 480 {
  return useSyncExternalStore(
    subscribe,
    () => {
      if (width === 480 && matchMedia('(min-width: 54rem)').matches) return 480;
      if (matchMedia('(min-width: 38rem)').matches) return 320;
      return matchMedia('(min-width: 22.5rem)').matches ? 240 : 200;
    },
    () => 200,
  );
}
