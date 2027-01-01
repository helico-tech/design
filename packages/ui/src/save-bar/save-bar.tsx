'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { useLeaveGuard } from '../core/dirty';
import { useFocusAfterRemoval } from '../core/focus';
import { usePlatform } from '../core/key-caps';
import { matchesKeys } from '../core/keys';
import { useDesign } from '../design/provider';
import type { saveBarSpec } from './save-bar.spec';

export interface SaveBarProps extends React.ComponentProps<'div'> {
  /** Whether the app has unsaved changes. Clear only when a save or reset succeeds. */
  dirty: boolean;
  /** A save the app runs elsewhere is in progress. */
  saving?: boolean;
  /** Resolving `false` or rejecting keeps the bar open and shows an error. */
  onSave: () => void | boolean | Promise<void | boolean>;
  /** Discards the edits. Leave out when there is no way to undo them. */
  onReset?: () => void;
  /** Number of unsaved changes. */
  count?: number;
  /** Ask before reloading or leaving the document. An app with client routes handles those itself. */
  guard?: boolean;
  /** Whether the bar goes before or after children. Without children, place it in the document yourself. */
  placement?: (typeof saveBarSpec.axes.placement)[number];
}

export function SaveBar({
  dirty,
  saving = false,
  onSave,
  onReset,
  count,
  guard,
  placement = 'bottom',
  children,
  ...props
}: SaveBarProps): React.ReactElement {
  const { strings } = useDesign();
  const { platform } = usePlatform();
  const [busy, setBusy] = React.useState(false);
  const [complete, setComplete] = React.useState(false);
  const [error, setError] = React.useState<string>();
  const pending = React.useRef(false);
  const [wasDirty, setWasDirty] = React.useState(dirty);
  if (wasDirty !== dirty) {
    setWasDirty(dirty);
    setError(undefined);
    setComplete(false);
  }
  useLeaveGuard(dirty && guard === true);

  const save = async (): Promise<void> => {
    if (!dirty || pending.current || saving) return;
    pending.current = true;
    setBusy(true);
    setComplete(false);
    setError(undefined);
    try {
      if ((await onSave()) === false) setError(strings.saveFailed);
      else setComplete(true);
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message
          ? strings.notSaved.replace('{reason}', () => reason.message)
          : strings.saveFailed,
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const onKey = React.useEffectEvent((event: KeyboardEvent) => {
    if (!dirty || event.defaultPrevented || event.isComposing || !matchesKeys(event, 'Mod+S', platform)) return;
    event.preventDefault();
    if (!event.repeat) void save();
  });
  React.useEffect(() => {
    const listener = (event: KeyboardEvent): void => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const loading = busy || saving;
  const bar = dirty ? (
    <SaveActions
      loading={loading}
      error={error}
      count={count}
      onSave={() => void save()}
      onReset={
        onReset &&
        (() => {
          setComplete(false);
          setError(undefined);
          onReset();
        })
      }
    />
  ) : null;
  return (
    <div
      {...props}
      data-slot="save-bar"
      data-placement={placement}
      data-loading={loading ? '' : undefined}
      data-complete={dirty && complete ? '' : undefined}
    >
      {placement === 'top' ? bar : null}
      {children}
      {placement === 'bottom' ? bar : null}
    </div>
  );
}

function SaveActions({
  loading,
  error,
  count,
  onSave,
  onReset,
}: {
  loading: boolean;
  error?: string;
  count?: number;
  onSave: () => void;
  onReset?: () => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const ref = useFocusAfterRemoval<HTMLDivElement>();
  return (
    <div ref={ref} data-slot="save-bar-actions">
      <output data-slot="save-bar-message">
        {count === undefined ? strings.unsavedChanges : strings.unsavedCount.replace('{count}', String(count))}
      </output>
      {error ? (
        <span data-slot="save-bar-error" role="alert">
          {error}
        </span>
      ) : null}
      {onReset ? (
        <Button disabled={loading} onClick={onReset}>
          {strings.discardChanges}
        </Button>
      ) : null}
      <Button loading={loading} onClick={onSave}>
        {strings.saveChanges}
      </Button>
    </div>
  );
}
