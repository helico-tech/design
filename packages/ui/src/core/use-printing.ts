import * as React from 'react';
import { flushSync } from 'react-dom';

/** Whether the page is on its way to paper. */
export function usePrinting(): boolean {
  const [isPrinting, setIsPrinting] = React.useState(false);
  React.useEffect(() => {
    // The browser takes its picture right after this event, so React cannot wait.
    const start = (): void => flushSync(() => setIsPrinting(true));
    const end = (): void => setIsPrinting(false);
    window.addEventListener('beforeprint', start);
    window.addEventListener('afterprint', end);
    return () => {
      window.removeEventListener('beforeprint', start);
      window.removeEventListener('afterprint', end);
    };
  }, []);
  return isPrinting;
}
