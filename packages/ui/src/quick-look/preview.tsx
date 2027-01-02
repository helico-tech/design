import * as React from 'react';
import { AsyncBoundary } from '../async-boundary/async-boundary';
import { Skeleton } from '../skeleton/skeleton';

/** People who hold an arrow key go over many things. Only what they stop at is asked for. In milliseconds. */
const pause = 80;

interface PreviewProps<Item, Data> {
  item: Item;
  load: ((item: Item, signal: AbortSignal) => Promise<Data>) | undefined;
  render: (item: Item, data: Data) => React.ReactNode;
  /** The button to try again goes away when people press it. */
  onRetry: () => void;
}

/** What one thing looks like. Give it the key of the thing: then what comes late for another one has no place to go to. */
export function Preview<Item, Data>({ item, load, render, onRetry }: PreviewProps<Item, Data>): React.ReactElement {
  const isLate = load !== undefined;
  const [answer, setAnswer] = React.useState<{ data: Data } | 'failed' | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  const ask = React.useEffectEvent(async (signal: AbortSignal): Promise<void> => {
    let next: { data: Data } | 'failed';
    try {
      next = { data: await load!(item, signal) };
    } catch {
      next = 'failed';
    }
    if (!signal.aborted) setAnswer(next);
  });
  React.useEffect(() => {
    if (!isLate) return;
    const controller = new AbortController();
    const timer = setTimeout(() => void ask(controller.signal), pause);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isLate, attempt]);

  // Without `load` nobody reads the data.
  const ready = isLate ? answer : { data: undefined as Data };
  return (
    <AsyncBoundary
      status={ready === null ? 'loading' : ready === 'failed' ? 'error' : 'ready'}
      skeleton={<Skeleton shape="block" />}
      onRetry={() => {
        onRetry();
        setAnswer(null);
        setAttempt(attempt + 1);
      }}
    >
      {ready === null || ready === 'failed' ? null : <Drawn draw={() => render(item, ready.data)} />}
    </AsyncBoundary>
  );
}

/** A component of its own, so that a mistake in the preview stays in the boundary around it. */
const Drawn = ({ draw }: { draw: () => React.ReactNode }): React.ReactNode => draw();
