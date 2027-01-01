'use client';

import * as React from 'react';
import { EmptyState } from '../empty-state/empty-state';
import { useDesign } from '../design/provider';
import { Skeleton } from '../skeleton/skeleton';
import type { asyncBoundarySpec } from './async-boundary.spec';

export type AsyncStatus = (typeof asyncBoundarySpec.attributes.status)[number];

export interface AsyncBoundaryProps extends Omit<React.ComponentProps<'div'>, 'onError'> {
  /** Use `refreshing` with the last result as children while requesting a new one. `loading` is for the first load. */
  status?: AsyncStatus;
  skeleton?: React.ReactNode;
  empty?: React.ReactNode;
  error?: React.ReactNode;
  onRetry?: () => void;
  /** Time in milliseconds before showing the loader or announcing that it is loading. */
  delay?: number;
  /** Last successful refresh. Shown with stale content as a local date and time. */
  updatedAt?: Date;
  /** A render failed. Request failures are reported by setting `status="error"`. */
  onError?: (error: Error, info: React.ErrorInfo) => void;
  /** Change this when the content changes to try rendering a failed child again. */
  resetKey?: string | number;
}

interface CatchState {
  failed: boolean;
  key?: string | number;
  status?: AsyncStatus;
}

interface CatchProps extends Omit<AsyncBoundaryProps, 'ref'> {
  contentRef?: React.Ref<HTMLDivElement>;
}

class CatchContent extends React.Component<CatchProps, CatchState> {
  override state: CatchState = { failed: false, key: this.props.resetKey, status: this.props.status };

  static getDerivedStateFromError(): Pick<CatchState, 'failed'> {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: AsyncBoundaryProps, state: CatchState): CatchState | null {
    return state.key === props.resetKey && state.status === props.status
      ? null
      : {
          failed: false,
          key: props.resetKey,
          status: props.status,
        };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  override render(): React.ReactNode {
    const { onRetry, status, contentRef, ...props } = this.props;
    const retry = this.state.failed
      ? () => {
          onRetry?.();
          this.setState({ failed: false });
        }
      : onRetry;
    return (
      <BoundaryContent {...props} ref={contentRef} status={this.state.failed ? 'error' : status} onRetry={retry} />
    );
  }
}

/** Content that comes from a server: it shows that it is loading, empty, old or failed, and catches what fails while it is drawn. */
export function AsyncBoundary({ ref, ...props }: AsyncBoundaryProps): React.ReactElement {
  return <CatchContent {...props} contentRef={ref} />;
}

function BoundaryContent({
  status = 'ready',
  delay = 200,
  skeleton,
  empty,
  error,
  onRetry,
  updatedAt,
  children,
  resetKey: _resetKey,
  onError: _onError,
  ...props
}: AsyncBoundaryProps): React.ReactElement {
  const { strings, locale, timeZone } = useDesign();
  const waiting = status === 'loading' || status === 'refreshing';
  const [delayed, setDelayed] = React.useState(false);
  React.useEffect(() => {
    if (!waiting || delay <= 0) return;
    const timeout = window.setTimeout(() => setDelayed(true), delay);
    return () => {
      window.clearTimeout(timeout);
      setDelayed(false);
    };
  }, [waiting, delay]);
  const loading = waiting && (delay <= 0 || delayed);
  const knownDate = updatedAt && Number.isFinite(updatedAt.getTime());
  const [last, setLast] = React.useState('');
  const message = loading
    ? strings.loading
    : status === 'error'
      ? strings.asyncError
      : status === 'empty'
        ? strings.asyncEmpty
        : status === 'stale'
          ? strings.asyncStale
          : status === 'ready'
            ? strings.asyncReady
            : '';
  const announce = waiting && !loading ? last : message;
  if (announce !== last) setLast(announce);
  return (
    <div {...props} data-slot="async-boundary" data-status={status} data-loading={loading ? '' : undefined}>
      <output data-visually-hidden="">{announce}</output>
      <div data-slot="async-boundary-content" aria-busy={waiting}>
        {status === 'loading' ? (
          loading ? (
            <div data-slot="async-boundary-skeleton">{skeleton ?? <Skeleton />}</div>
          ) : null
        ) : status === 'empty' ? (
          <div data-slot="async-boundary-empty">{empty ?? <EmptyState title={strings.asyncEmpty} />}</div>
        ) : status === 'error' ? (
          <div data-slot="async-boundary-error">
            {error ?? <EmptyState role={undefined} kind="error" title={strings.asyncError} onRetry={onRetry} />}
          </div>
        ) : (
          children
        )}
      </div>
      <span data-slot="async-boundary-refreshing" aria-hidden="true">
        {strings.loading}
      </span>
      {status === 'stale' ? (
        <div data-slot="async-boundary-stale">
          {strings.asyncStale}
          {knownDate ? (
            <>
              {' '}
              <time data-slot="async-boundary-updated" dateTime={updatedAt.toISOString()} suppressHydrationWarning>
                {new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(
                  updatedAt,
                )}
              </time>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
