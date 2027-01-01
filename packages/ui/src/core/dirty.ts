import * as React from 'react';

/** Ask before unloading the document. An app with client routes handles those itself. */
export function useLeaveGuard(enabled: boolean): void {
  React.useEffect(() => {
    if (!enabled) return;
    const beforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [enabled]);
}
