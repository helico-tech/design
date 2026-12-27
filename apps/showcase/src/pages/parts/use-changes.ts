import { toast } from '@helico-tech/ui';
import * as React from 'react';
import { useKept } from '../../data/kept';

type Parts<Part> = Readonly<Record<string, Partial<Part> | undefined>>;

interface Step<Part> {
  title: string;
  ids: readonly string[];
  /** What changed, with the values from before. */
  before: Parts<Part>;
}

export interface Changes<Part> {
  /** By id, what is different from the data. */
  changes: Parts<Part>;
  /** Changes some things and says so, with a way back. */
  act: (title: string, ids: Iterable<string>, part: Partial<Part>) => void;
  /** Without a message and without a way back, for what happens by itself, such as "read". */
  note: (ids: Iterable<string>, part: Partial<Part>) => void;
  /** Takes the last step back. `Mod+Z` does it too, but not in a field with text. */
  undo: () => void;
  /** What `undo` would take back. */
  last: string | undefined;
}

/** One message at a time: after another change, its button would undo that one. */
const message = 'undo';

/**
 * What people did to a long list. The list itself never changes, so 5,000 rows cost nothing until somebody changes one. It
 * stays while the tab is open. `onUndo` hears which things are as they were.
 */
export function useChanges<Part extends object>(
  name: string,
  onUndo?: (ids: readonly string[]) => void,
): Changes<Part> {
  const [changes, setChanges] = useKept<Parts<Part>>(name, {});
  const [steps, setSteps] = React.useState<readonly Step<Part>[]>([]);
  // Two changes can come before React draws again.
  const now = React.useRef(changes);
  const set = (next: Parts<Part>): void => {
    now.current = next;
    setChanges(next);
  };

  const write = (ids: readonly string[], part: Partial<Part>): Parts<Part> => {
    const next = { ...now.current };
    const before: Record<string, Partial<Part>> = {};
    for (const id of ids) {
      const old = next[id];
      before[id] = Object.fromEntries(Object.keys(part).map((key) => [key, old?.[key as keyof Part]])) as Partial<Part>;
      next[id] = { ...old, ...part };
    }
    set(next);
    return before;
  };

  const last = steps.at(-1);
  const undo = (): void => {
    if (!last) return;
    const next = { ...now.current };
    for (const id of last.ids) {
      const known = Object.entries({ ...next[id], ...last.before[id] }).filter(([, value]) => value !== undefined);
      next[id] = Object.fromEntries(known) as Partial<Part>;
    }
    set(next);
    setSteps(steps.slice(0, -1));
    toast(`Undone: ${last.title}`, { id: message });
    onUndo?.(last.ids);
  };
  const latest = React.useEffectEvent(undo);

  React.useEffect(() => {
    const listen = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 'z' || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey)
        return;
      const { target } = event;
      // Words that people type belong to the browser.
      if (target instanceof Element && target.closest('input:not([type="checkbox"]), textarea, [role="dialog"]'))
        return;
      event.preventDefault();
      latest();
    };
    addEventListener('keydown', listen);
    return () => removeEventListener('keydown', listen);
  }, []);
  const press = React.useRef(undo);
  React.useLayoutEffect(() => {
    press.current = undo;
  });

  return {
    changes,
    act: (title, some, part) => {
      const ids = [...some];
      setSteps([...steps, { title, ids, before: write(ids, part) }]);
      toast(title, { id: message, action: { label: 'Undo', onClick: () => press.current() } });
    },
    note: (some, part) => void write([...some], part),
    undo,
    last: last?.title,
  };
}
