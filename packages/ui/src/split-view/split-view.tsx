'use client';

import * as React from 'react';
import { Divider } from '../core/divider';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { fill } from '../core/locale';
import { ScrollPart } from '../core/scroll-part';
import { useControlled } from '../core/use-controlled';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import type { splitViewSpec } from './split-view.spec';

/** One pane of a `SplitView`. */
export interface SplitPane {
  id: string;
  /** What is in it. Screen readers say it, and the line beside it has the same name. */
  label: string;
  /** Its size until people change it. Leave it out for the pane that takes the room that is left: exactly one. */
  size?: (typeof splitViewSpec.attributes.size)[number];
  /** In pixels. Without it 160, or 80 for panes below each other. The pane without a size keeps so much room too. */
  min?: number;
  /** In pixels, and never more than the room that there is. */
  max?: number;
  /** Enter on the line beside it folds it away, and opens it again. */
  collapsible?: boolean;
  /** Stays above what scrolls: a `Toolbar`, a `FilterBar`. */
  header?: React.ReactNode;
  children: React.ReactNode;
  /** Stays below it: a `StatusBar`, a field to write in. */
  footer?: React.ReactNode;
  /** The content scrolls by itself, such as a `List` or `DataTable` with `fill`. */
  flush?: boolean;
}

/** What people did to the panes. Plain data, so an app can keep it. What is not in it is as in `panes`. */
export interface SplitLayout {
  /** In pixels, by id. */
  sizes?: Readonly<Record<string, number>>;
  /** Ids. */
  folded?: readonly string[];
}

export interface SplitViewProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** From start to end. One that is `false` or `null` is not there now. */
  panes: readonly (SplitPane | false | null | undefined)[];
  /** `vertical`: the panes stand below each other, and stay so on a phone. */
  orientation?: (typeof splitViewSpec.axes.orientation)[number];
  layout?: SplitLayout;
  defaultLayout?: SplitLayout;
  onLayoutChange?: (layout: SplitLayout) => void;
  /** Keeps the layout in this browser under this name. Not with `layout`, which the app keeps itself. */
  storageKey?: string;
  /** The id of the pane on a phone, where one shows at a time. For the address of the page. */
  shown?: string;
  defaultShown?: string;
  /** The button "Back" of a pane was pressed. */
  onShownChange?: (id: string) => void;
}

const defaultMin = { horizontal: 160, vertical: 80 } as const;
const defaultMax = 960;

/** Storage can be off, full, or have something else under this name. */
function readLayout(key: string): SplitLayout | undefined {
  try {
    const found: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (typeof found !== 'object' || found === null) return undefined;
    const { sizes, folded } = found as Record<string, unknown>;
    return {
      sizes: Object.fromEntries(
        Object.entries(typeof sizes === 'object' && sizes !== null ? sizes : {}).filter(
          (entry): entry is [string, number] => Number.isFinite(entry[1]),
        ),
      ),
      folded: Array.isArray(folded) ? folded.filter((id): id is string => typeof id === 'string') : [],
    };
  } catch {
    return undefined;
  }
}

function writeLayout(key: string, layout: SplitLayout): void {
  try {
    localStorage.setItem(key, JSON.stringify(layout));
  } catch {
    // The layout then lasts as long as the page.
  }
}

/**
 * Panes beside each other with lines that people drag, such as a list and a message. On a phone one pane shows at a time,
 * with a button back. The page around it needs a height: put it in an `AppShell` with `content="flush"`, or in a pane.
 */
export function SplitView({
  panes: given,
  orientation = 'horizontal',
  layout: layoutProp,
  defaultLayout,
  onLayoutChange,
  storageKey,
  shown: shownProp,
  defaultShown,
  onShownChange,
  ref,
  ...props
}: SplitViewProps): React.ReactElement {
  const { strings } = useDesign();
  const [root, setRoot] = useOwnElement(ref);
  const panes = given.filter((pane): pane is SplitPane => Boolean(pane));
  const [layout, setLayoutState] = useControlled<SplitLayout>(layoutProp, defaultLayout ?? {}, onLayoutChange);
  const setLayout = (next: SplitLayout): void => {
    setLayoutState(next);
    if (storageKey !== undefined && layoutProp === undefined) writeLayout(storageKey, next);
  };
  // After the first paint of the server, which does not know it. Before the first one of the browser.
  const restore = React.useEffectEvent((key: string) => {
    const kept = layoutProp === undefined ? readLayout(key) : undefined;
    if (kept) setLayoutState(kept);
  });
  React.useLayoutEffect(() => {
    if (storageKey !== undefined) restore(storageKey);
  }, [storageKey]);

  const [shownId, setShown] = useControlled(shownProp, defaultShown ?? panes[0]?.id ?? '', onShownChange);
  const shown = panes.some(({ id }) => id === shownId) ? shownId : panes[0]?.id;
  const folded = layout.folded ?? [];
  const elements = React.useRef(new Map<string, HTMLElement>());

  const growing = panes.findIndex(({ size }) => size === undefined);
  const wide = panes[growing]?.id;
  // The pane with the focus can go away: on a phone, or when the app folds it. Then the next key would start at the top.
  const before = React.useRef({ shown, wide, folded: '' });
  const nowFolded = folded.join(' ');
  React.useLayoutEffect(() => {
    const last = before.current;
    before.current = { shown, wide, folded: nowFolded };
    if (last.shown === shown && last.folded === nowFolded) return;
    // A folded pane has no place at all. One behind another keeps its place, and nobody sees it.
    const isGone = (element: Element | null | undefined): boolean =>
      element?.checkVisibility({ visibilityProperty: true }) === false;
    const focused = document.activeElement;
    // Safari gives no focus to a button that people press, so there "Back" leaves none.
    const isLost =
      focused === document.body
        ? last.shown !== undefined && last.shown !== shown && isGone(elements.current.get(last.shown))
        : root?.contains(focused) && isGone(focused);
    if (!isLost) return;
    const next = [shown, wide]
      .map((id) => elements.current.get(id ?? ''))
      .find((element) => element && !isGone(element));
    next?.focus({ preventScroll: true });
  }, [root, shown, nowFolded, wide]);
  /**
   * When the app takes a pane away: the large one, or on a phone the one that shows. This runs later, when both are known.
   */
  const instead = (): HTMLElement | undefined =>
    [before.current.wide, before.current.shown]
      .map((id) => elements.current.get(id ?? ''))
      .find((element) => element?.checkVisibility({ visibilityProperty: true }));

  // What the browser made of the sizes: the design gives the first ones, and a small window makes panes smaller.
  const [seen, setSeen] = React.useState<Readonly<Record<string, number>>>({});
  const ids = panes.map(({ id }) => id).join(' ');
  const measure = React.useEffectEvent(() => {
    const next: Record<string, number> = {};
    for (const [id, element] of elements.current) {
      const { width, height } = element.getBoundingClientRect();
      next[id] = Math.round(orientation === 'horizontal' ? width : height);
    }
    if (panes.some(({ id }) => next[id] !== seen[id])) setSeen(next);
  });
  React.useLayoutEffect(() => {
    // Now, and not when the observer says it: the next key can come first.
    // oxlint-disable-next-line react/set-state-in-effect -- Only the browser knows it.
    measure();
  }, [layout, orientation, ids]);
  React.useLayoutEffect(() => {
    const observer = new ResizeObserver(() => measure());
    for (const element of elements.current.values()) observer.observe(element);
    return () => observer.disconnect();
  }, [ids]);
  /** How much larger a pane can become before the one that takes the rest is too small. */
  const room = wide === undefined ? Infinity : (seen[wide] ?? 0) - (panes[growing]?.min ?? defaultMin[orientation]);

  return (
    <div {...props} ref={setRoot} data-slot="split-view" data-orientation={orientation}>
      {panes.map((pane, index) => {
        const { id, label, size, min = defaultMin[orientation], max = defaultMax, collapsible } = pane;
        // The line stands on the side of the pane that takes what is left.
        const isBefore = growing === -1 || index < growing;
        const isFolded = folded.includes(id);
        const now = seen[id] ?? 0;
        const divider =
          size === undefined ? null : (
            <Divider
              slot="split-view-divider"
              label={fill(strings.resizePane, { name: label })}
              // The line of panes beside each other stands upright.
              orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
              side={isBefore ? 'start' : 'end'}
              size={isFolded ? 0 : now}
              range={[min, Math.max(min, Math.min(max, now + Math.max(0, room)))]}
              {...(isFolded ? { 'aria-valuemin': 0 } : {})}
              onResize={(next) => {
                if (!isFolded && next !== null && next === layout.sizes?.[id]) return;
                const sizes = { ...layout.sizes };
                if (next === null) delete sizes[id];
                else sizes[id] = next;
                setLayout({ ...layout, sizes, folded: folded.filter((one) => one !== id) });
              }}
              {...(collapsible
                ? {
                    onFold: () =>
                      setLayout({
                        ...layout,
                        folded: isFolded ? folded.filter((one) => one !== id) : [...folded, id],
                      }),
                  }
                : {})}
            />
          );
        const previous = panes[index - 1];
        return (
          <React.Fragment key={id}>
            {isBefore ? null : divider}
            <Pane
              pane={pane}
              own={layout.sizes?.[id]}
              isShown={id === shown}
              isFolded={isFolded}
              onElement={(element) => {
                if (element) elements.current.set(id, element);
                else elements.current.delete(id);
              }}
              instead={instead}
              back={
                previous && orientation === 'horizontal' ? (
                  <IconButton
                    label={strings.back}
                    icon={<Icon name="back" />}
                    tooltip={false}
                    onClick={() => setShown(previous.id)}
                  />
                ) : null
              }
            />
            {isBefore ? divider : null}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function Pane({
  pane: { id, label, size, min, header, children, footer, flush = false },
  own,
  isShown,
  isFolded,
  onElement,
  instead,
  back,
}: {
  pane: SplitPane;
  own: number | undefined;
  isShown: boolean;
  isFolded: boolean;
  onElement: (element: HTMLElement | null) => void;
  /** Where the focus goes when this pane is gone. */
  instead: () => HTMLElement | undefined;
  back: React.ReactNode;
}): React.ReactElement {
  const ref = useFocusAfterRemoval<HTMLElement>(undefined, instead);
  const give = React.useEffectEvent(onElement);
  React.useLayoutEffect(() => {
    give(ref.current);
    return () => give(null);
  }, [id, ref]);
  // Not a `style` in React: a strict content policy blocks that in the HTML of a server, and nothing repairs it.
  React.useLayoutEffect(() => {
    if (own === undefined) ref.current?.style.removeProperty('--_pane');
    else ref.current?.style.setProperty('--_pane', `${own}px`);
  }, [own, ref]);
  const least = size === undefined ? min : undefined;
  React.useLayoutEffect(() => {
    if (least === undefined) ref.current?.style.removeProperty('--_least');
    else ref.current?.style.setProperty('--_least', `${least}px`);
  }, [least, ref]);
  return (
    <section
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      data-slot="split-pane"
      data-size={size}
      data-shown={isShown ? '' : undefined}
      data-folded={isFolded ? '' : undefined}
      data-flush={flush ? '' : undefined}
    >
      {back ? <div data-slot="split-pane-back">{back}</div> : null}
      {hasContent(header) ? <div data-slot="split-pane-header">{header}</div> : null}
      {flush ? (
        <div data-slot="split-pane-body">{children}</div>
      ) : (
        <ScrollPart slot="split-pane-body">{children}</ScrollPart>
      )}
      {hasContent(footer) ? <div data-slot="split-pane-footer">{footer}</div> : null}
    </section>
  );
}
