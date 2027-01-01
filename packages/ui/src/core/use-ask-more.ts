import * as React from 'react';

export interface AskMoreOptions {
  /** The app has more, and people are near the end. */
  wanted: boolean;
  count: number;
  /** The key of the last line. */
  lastKey: string;
  onMore: (() => void) | undefined;
}

/**
 * Asks for the next rows by itself, once for each end that people come to. When an answer adds nothing that they see, as in
 * groups that are closed, the end is the same one: without this the list would ask until the server has no more. The button
 * below it still asks.
 */
export function useAskMore({ wanted, count, lastKey, onMore }: AskMoreOptions): void {
  const ask = React.useEffectEvent(() => onMore?.());
  const end = `${count} ${lastKey}`;
  const asked = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (asked.current === end) return;
    // After a filter or a refresh the list can come to an old end again, and that is a new question.
    asked.current = null;
    if (!wanted) return;
    asked.current = end;
    ask();
  }, [wanted, end]);
}
