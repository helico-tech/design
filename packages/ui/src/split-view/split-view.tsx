'use client';

import * as React from 'react';
import { Divider } from '../core/divider';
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
  /** In pixels. */
  min?: number;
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

const defaultMin = 160;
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

  // The pane with the focus can go away on a phone. Then the next key would start at the top of the page.
  const before = React.useRef(shown);
  React.useLayoutEffect(() => {
    if (before.current === shown) return;
    before.current = shown;
    const focused = document.activeElement;
    const isLost = focused === document.body || (root?.contains(focused) && focused?.getClientRects().length === 0);
    if (isLost && shown !== undefined) elements.current.get(shown)?.focus({ preventScroll: true });
  }, [root, shown]);

  const growing = panes.findIndex(({ size }) => size === undefined);
  return (
    <div {...props} ref={setRoot} data-slot="split-view" data-orientation={orientation}>
      {panes.map((pane, index) => {
        const { id, label, size, min = defaultMin, max = defaultMax, collapsible } = pane;
        // The line stands on the side of the pane that takes what is left.
        const isBefore = growing === -1 || index < growing;
        const isFolded = folded.includes(id);
        const divider =
          size === undefined ? null : (
            <PaneDivider
              label={fill(strings.resizePane, { name: label })}
              orientation={orientation}
              side={isBefore ? 'start' : 'end'}
              pane={() => elements.current.get(id)}
              own={layout.sizes?.[id]}
              range={[min, max]}
              isFolded={isFolded}
              onResize={(next) => {
                const sizes = { ...layout.sizes };
                if (next === null) delete sizes[id];
                else sizes[id] = next;
                setLayout({ ...layout, sizes, folded: folded.filter((one) => one !== id) });
              }}
              onFold={
                collapsible
                  ? () =>
                      setLayout({
                        ...layout,
                        folded: isFolded ? folded.filter((one) => one !== id) : [...folded, id],
                      })
                  : undefined
              }
            />
          );
        const previous = panes[index - 1];
        return (
          <React.Fragment key={id}>
            {isBefore ? null : divider}
            <Pane
              pane={pane}
              own={layout.sizes?.[id]}
              orientation={orientation}
              isShown={id === shown}
              isFolded={isFolded}
              onElement={(element) => {
                if (element) elements.current.set(id, element);
                else elements.current.delete(id);
              }}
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
  pane: { id, label, size, header, children, footer, flush = false },
  own,
  orientation,
  isShown,
  isFolded,
  onElement,
  back,
}: {
  pane: SplitPane;
  own: number | undefined;
  orientation: 'horizontal' | 'vertical';
  isShown: boolean;
  isFolded: boolean;
  onElement: (element: HTMLElement | null) => void;
  back: React.ReactNode;
}): React.ReactElement {
  const ref = React.useRef<HTMLElement>(null);
  const give = React.useEffectEvent(onElement);
  React.useLayoutEffect(() => {
    give(ref.current);
    return () => give(null);
  }, [id]);
  // Not a `style` in React: a strict content policy blocks that in the HTML of a server, and nothing repairs it.
  React.useLayoutEffect(() => {
    if (own === undefined) ref.current?.style.removeProperty('--_pane');
    else ref.current?.style.setProperty('--_pane', `${own}px`);
  }, [own, orientation]);
  return (
    <section
      ref={ref}
      aria-label={label}
      tabIndex={-1}
      data-slot="split-pane"
      data-size={size}
      data-shown={isShown ? '' : undefined}
      data-folded={isFolded ? '' : undefined}
      inert={isFolded || undefined}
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

function PaneDivider({
  pane,
  own,
  isFolded,
  orientation,
  onFold,
  ...props
}: {
  label: string;
  orientation: 'horizontal' | 'vertical';
  side: 'end' | 'start';
  pane: () => HTMLElement | undefined;
  own: number | undefined;
  range: readonly [number, number];
  isFolded: boolean;
  onResize: (size: number | null) => void;
  onFold: (() => void) | undefined;
}): React.ReactElement {
  // The size of the design is known only in the page.
  const [measured, setMeasured] = React.useState(0);
  const find = React.useEffectEvent(pane);
  React.useLayoutEffect(() => {
    const element = find();
    if (!element) return;
    const measure = (): void => {
      const { width, height } = element.getBoundingClientRect();
      setMeasured(Math.round(orientation === 'horizontal' ? width : height));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [orientation]);
  return (
    <Divider
      {...props}
      slot="split-view-divider"
      // The line of panes beside each other stands upright.
      orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
      size={isFolded ? 0 : (own ?? measured)}
      {...(onFold ? { onFold } : {})}
    />
  );
}
