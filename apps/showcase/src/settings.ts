import type { Accent, Density, Direction, Scheme, Transparency, WindowState } from '@helico-tech/ui';
import * as React from 'react';
import type { LoadedDesign } from './designs';

/** Everything that changes the look is in the URL, so each state of each page has an address for tests and links. */
export interface Settings {
  design: string;
  scheme: Scheme;
  density: Density | undefined;
  dir: Direction;
  accent: Accent;
  transparency: Transparency;
  /** `undefined` follows the browser window. A frame never has the focus, so it says `active`. */
  window: WindowState | undefined;
  /** Only the page itself: no switcher, and the page fills the browser window. */
  embed: boolean;
}

const values = {
  scheme: ['system', 'light', 'dark'],
  density: ['compact', 'regular', 'relaxed'],
  dir: ['ltr', 'rtl'],
  accent: ['default', 'blue', 'orange', 'teal', 'yellow', 'purple', 'pink', 'green', 'gray'],
  transparency: ['full', 'reduced'],
  window: ['active', 'inactive'],
} as const;

function pick<const Value extends string>(options: readonly Value[], text: string | null): Value | undefined {
  return options.find((option) => option === text);
}

export function readSettings(search: string, designs: readonly LoadedDesign[]): Settings {
  const query = new URLSearchParams(search);
  const design = designs.find(({ id }) => id === query.get('design')) ?? designs[0];
  if (!design) throw new Error('There is no folder packages/design-*.');
  return {
    design: design.id,
    scheme: pick(values.scheme, query.get('scheme')) ?? 'system',
    density: pick(values.density, query.get('density')),
    dir: pick(values.dir, query.get('dir')) ?? 'ltr',
    accent: pick(values.accent, query.get('accent')) ?? 'default',
    transparency: pick(values.transparency, query.get('transparency')) ?? 'full',
    window: pick(values.window, query.get('window')),
    embed: query.has('embed'),
  };
}

/** The address of another page, or of this one with other settings. `null` removes a setting. */
export function addressOf(path: string, change: Readonly<Record<string, string | null>> = {}): string {
  const query = new URLSearchParams(location.search);
  for (const [name, value] of Object.entries(change)) {
    if (value === null) query.delete(name);
    else query.set(name, value);
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

const changeEvent = 'showcase:address';

/** What scrolls when the switches stand above the page. Else it is the document, and the browser keeps the place itself. */
const stage = (): Element | null => document.querySelector('.stage > [data-contained]');
/** Of each step in the history, how far the stage was scrolled. */
const places = new Map<number, number>();
const stepNow = (): number => (history.state as { step?: number } | null)?.step ?? 0;
let lastStep = 0;
let arriving = false;

export function navigate(address: string, { replace = false, arrive = false } = {}): void {
  if (replace) history.replaceState(history.state, '', address);
  else {
    places.set(stepNow(), stage()?.scrollTop ?? 0);
    lastStep += 1;
    history.pushState({ step: lastStep }, '', address);
  }
  arriving = arrive;
  dispatchEvent(new Event(changeEvent));
}

/**
 * Puts people where a browser puts them after a link: at the top of a new page, with the focus at its start. The way
 * back leads to the place that they left.
 */
export function Arrival({ address }: { address: string }): null {
  const known = React.useRef(address);
  // A page that is still loading hides this too, and it runs again when the page is there.
  React.useLayoutEffect(() => {
    if (known.current === address && !arriving) return;
    known.current = address;
    const top = places.get(stepNow());
    if (arriving) {
      arriving = false;
      (stage() ?? document.documentElement).scrollTop = 0;
      document.querySelector('main')?.focus({ preventScroll: true });
    } else if (top !== undefined) {
      places.delete(stepNow());
      stage()?.scrollTo(0, top);
    }
  });
  return null;
}

function subscribe(onChange: () => void): () => void {
  addEventListener('popstate', onChange);
  addEventListener(changeEvent, onChange);
  return () => {
    removeEventListener('popstate', onChange);
    removeEventListener(changeEvent, onChange);
  };
}

export function useAddress(): { path: string; search: string } {
  const address = React.useSyncExternalStore(subscribe, () => location.pathname + location.search);
  const [path = '/', search = ''] = address.split('?');
  return { path, search };
}

/** State of a page that a reload and a copied link must keep, such as the open row. */
export function useQueryState(name: string, fallback: string): [string, (value: string) => void] {
  const { path, search } = useAddress();
  const value = new URLSearchParams(search).get(name) ?? fallback;
  const setValue = (next: string): void =>
    navigate(addressOf(path, { [name]: next === fallback ? null : next }), { replace: true });
  return [value, setValue];
}

/** For links inside the showcase: the browser keeps its own meaning of a click with a modifier key. */
export function followLink(event: React.MouseEvent<HTMLAnchorElement>): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  event.preventDefault();
  navigate(event.currentTarget.pathname + event.currentTarget.search, { arrive: true });
}

interface ShowcaseContextValue {
  settings: Settings;
  designs: readonly LoadedDesign[];
}

export const ShowcaseContext: React.Context<ShowcaseContextValue | null> =
  React.createContext<ShowcaseContextValue | null>(null);

export function useShowcase(): ShowcaseContextValue {
  const context = React.use(ShowcaseContext);
  if (!context) throw new Error('useShowcase only works inside the showcase app.');
  return context;
}
