'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { useLeaveGuard } from '../core/dirty';
import { useFocusAfterRemoval } from '../core/focus';
import { usePlatform } from '../core/key-caps';
import { matchesKeys } from '../core/keys';
import { scrollParent } from '../core/scroll-parent';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import type { saveBarSpec } from './save-bar.spec';

export interface SaveBarProps extends React.ComponentProps<'div'> {
  /** Whether the app has unsaved changes. Clear only when a save or reset succeeds. */
  dirty: boolean;
  /** A save the app runs elsewhere is in progress. */
  saving?: boolean;
  /** A successful save is confirmed once `dirty` is false. Resolving `false` or rejecting shows an error instead. */
  onSave: () => void | boolean | Promise<void | boolean>;
  /** Discards the edits. Leave out when there is no way to undo them. */
  onReset?: () => void;
  /** Number of unsaved changes. */
  count?: number;
  /** Ask before reloading or leaving the document. An app with client routes handles those itself. */
  guard?: boolean;
  /** Which edge of the scrolling part holds the bar. Wrap the fields, or place the bar next to them in the same part. */
  placement?: (typeof saveBarSpec.axes.placement)[number];
}

/** Bring a focused control out from under the dock, even if it is already inside the scrolling viewport. */
function revealField(field: HTMLElement, bar: HTMLElement, placement: SaveBarProps['placement']): void {
  if (!field.isConnected || !bar.isConnected || field.ownerDocument.activeElement !== field) return;
  const dock = bar.getBoundingClientRect();
  const control = field.getBoundingClientRect();
  if (
    control.right <= dock.left ||
    control.left >= dock.right ||
    control.bottom <= dock.top ||
    control.top >= dock.bottom
  )
    return;
  const offset = placement === 'top' ? control.top - dock.bottom - 2 : control.bottom - dock.top + 2;
  scrollParent(bar)?.scrollBy({ top: offset, behavior: 'instant' });
}

const savedMoment = 1500;
const saveCommands = new WeakMap<HTMLElement, () => void>();

function barForFocus(doc: Document): HTMLElement | undefined {
  const focus = doc.activeElement;
  const dialog = focus?.closest('[role="dialog"], [role="alertdialog"]');
  const bars = [...doc.querySelectorAll<HTMLElement>('[data-slot="save-bar"]')].filter(
    (bar) =>
      bar.closest('[role="dialog"], [role="alertdialog"]') === dialog &&
      !bar.closest('[hidden], [inert], [aria-hidden="true"]') &&
      bar.getClientRects().length > 0,
  );
  for (let part = focus; part; part = part.parentElement) {
    const inside = bars.find((bar) => bar === part);
    if (inside) return inside;
    const sibling = bars.find((bar) => bar.parentElement === part && bar.hasAttribute('data-standalone'));
    if (sibling) return sibling;
  }
  return bars.length === 1 ? bars[0] : undefined;
}

/** Says that there are changes that are not saved, with the buttons to save or discard them. */
export function SaveBar({
  dirty,
  saving = false,
  onSave,
  onReset,
  count,
  guard,
  placement = 'bottom',
  children,
  ref,
  ...props
}: SaveBarProps): React.ReactElement {
  const { strings } = useDesign();
  const { platform } = usePlatform();
  const [root, setRoot] = useOwnElement(ref);
  const standalone = children == null;
  const [busy, setBusy] = React.useState(false);
  const [saved, setSaved] = React.useState<{ version: number; visible: boolean }>();
  const [error, setError] = React.useState<{ version: number; message: string }>();
  const pending = React.useRef(false);
  const [edit, setEdit] = React.useState({ dirty, version: 0 });
  if (edit.dirty !== dirty) setEdit({ dirty, version: edit.version + (dirty ? 1 : 0) });
  const [wasSaving, setWasSaving] = React.useState(saving);
  if (wasSaving !== saving) {
    setWasSaving(saving);
    if (!saving && dirty) setSaved(undefined);
  }
  const version = edit.version;
  const confirmed = !dirty && saved?.version === version;
  const complete = confirmed && saved.visible;
  React.useEffect(() => {
    if (!complete) return;
    const timeout = window.setTimeout(() => setSaved({ version, visible: false }), savedMoment);
    return () => window.clearTimeout(timeout);
  }, [complete, version]);
  // The live region must already be in the accessibility tree when its first message arrives.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);
  useLeaveGuard(dirty && guard === true);

  const save = async (): Promise<void> => {
    if (!dirty || pending.current || saving) return;
    pending.current = true;
    setBusy(true);
    setSaved(undefined);
    setError(undefined);
    try {
      if ((await onSave()) === false) setError({ version, message: strings.changesNotSaved });
      else setSaved({ version, visible: true });
    } catch (reason) {
      const message =
        reason instanceof Error && reason.message
          ? strings.notSaved.replace('{reason}', () => reason.message)
          : strings.changesNotSaved;
      setError({ version, message });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const onKey = React.useEffectEvent((event: KeyboardEvent) => {
    if (!root || event.isComposing || !matchesKeys(event, 'Mod+S', platform)) return;
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (!event.repeat) {
      const chosen = barForFocus(root.ownerDocument);
      if (chosen) saveCommands.get(chosen)?.();
    }
  });
  const runSave = React.useEffectEvent(() => void save());
  React.useEffect(() => {
    if (!root) return;
    const win = root.ownerDocument.defaultView;
    const listener = (event: KeyboardEvent): void => onKey(event);
    saveCommands.set(root, () => runSave());
    win?.addEventListener('keydown', listener);
    return () => {
      saveCommands.delete(root);
      win?.removeEventListener('keydown', listener);
    };
  }, [root]);

  const active = dirty || busy;
  React.useLayoutEffect(() => {
    if (!active && !complete) return;
    const actions = root?.querySelector<HTMLElement>(':scope > [data-slot="save-bar-actions"]');
    const area = standalone ? root?.parentElement : root;
    if (!actions || !area) return;
    let frame = 0;
    const schedule = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = area.ownerDocument.activeElement;
        if (field instanceof HTMLElement && area.contains(field) && !actions.contains(field))
          revealField(field, actions, placement);
      });
    };
    area.addEventListener('focusin', schedule);
    const size = new ResizeObserver(schedule);
    size.observe(actions);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      area.removeEventListener('focusin', schedule);
    };
  }, [root, standalone, placement, active, complete]);

  const loading = busy || saving;
  const changes = count === undefined ? strings.unsavedChanges : strings.unsavedCount.replace('{count}', String(count));
  const bar = active ? (
    <SaveActions
      loading={loading}
      error={dirty && error?.version === version ? error.message : undefined}
      message={changes}
      onSave={() => void save()}
      onReset={
        onReset &&
        (() => {
          setSaved(undefined);
          setError(undefined);
          onReset();
        })
      }
    />
  ) : complete ? (
    <div data-slot="save-bar-actions">
      <span data-slot="save-bar-message" aria-hidden="true">
        {strings.saveComplete}
      </span>
    </div>
  ) : null;
  return (
    <div
      {...props}
      ref={setRoot}
      data-slot="save-bar"
      data-standalone={standalone && bar ? '' : undefined}
      data-placement={placement}
      data-loading={loading ? '' : undefined}
      data-complete={complete ? '' : undefined}
    >
      <output data-visually-hidden="status" aria-atomic="true">
        {ready ? (confirmed ? strings.saveComplete : dirty ? changes : '') : ''}
      </output>
      {placement === 'top' ? bar : null}
      {children}
      {placement === 'bottom' ? bar : null}
    </div>
  );
}

function SaveActions({
  loading,
  error,
  message,
  onSave,
  onReset,
}: {
  loading: boolean;
  error?: string;
  message: string;
  onSave: () => void;
  onReset?: () => void;
}): React.ReactElement {
  const { strings } = useDesign();
  const ref = useFocusAfterRemoval<HTMLDivElement>();
  return (
    <div ref={ref} data-slot="save-bar-actions">
      <span data-slot="save-bar-message" aria-hidden="true">
        {message}
      </span>
      {error ? (
        <span data-slot="save-bar-error" role="alert">
          {error}
        </span>
      ) : null}
      {onReset ? (
        <Button variant="ghost" disabled={loading} onClick={onReset}>
          {strings.discardChanges}
        </Button>
      ) : null}
      <Button variant="primary" loading={loading} onClick={onSave}>
        {strings.saveChanges}
      </Button>
    </div>
  );
}
