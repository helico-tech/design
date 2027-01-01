'use client';

import * as React from 'react';
import { hasContent } from '../core/has-content';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { useControlled } from '../core/use-controlled';
import { useElementWidth } from '../core/use-element-width';
import { useOwnElement } from '../core/use-own-element';
import { useDesign } from '../design/provider';
import { inOrder, type PanelPlace, type PanelStep, placePanel, sameLayout, settleLayout, stepPanel } from './layout';
import type { panelGridSpec } from './panel-grid.spec';

type Variant = (typeof panelGridSpec.axes.variant)[number];

export interface PanelGridProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** What the panels are about, for people who hear the page. */
  label: string;
  /** A place for each panel. One without a place comes below the others, or in a gap that is large enough. */
  layout?: readonly PanelPlace[];
  defaultLayout?: readonly PanelPlace[];
  /** After each change that people make: at the end of a drag, and after a key or an action of the menu. */
  onLayoutChange?: (layout: PanelPlace[]) => void;
  /** Shows the handles, and the actions in the menu of each panel. */
  editable?: boolean;
  /** `flush`: one ground, with a line between the panels. */
  variant?: Variant;
  /** `Panel`s, and nothing else. A component of your own around a `Panel` needs its `id` as a prop too. */
  children?: React.ReactNode;
}

type PanelChange = Partial<Omit<PanelPlace, 'id'>>;

export interface PanelGridContextValue {
  placeOf: (id: string) => PanelPlace | undefined;
  editable: boolean;
  /** One column, as on a phone. People arrange a dashboard on a wide screen. */
  narrow: boolean;
  dragged: string | null;
  step: (id: string, name: string, step: PanelStep, panel: HTMLElement | null) => void;
  startDrag: (id: string, name: string, kind: 'move' | 'size', event: React.PointerEvent<HTMLElement>) => void;
}

export const PanelGridContext: React.Context<PanelGridContextValue | null> =
  React.createContext<PanelGridContextValue | null>(null);

const noPlaces: readonly PanelPlace[] = [];

/** Twelve can be cut in halves, thirds and quarters. `structure.css` has the same number. */
const columns = 12;

/** `normal` for a gap is none. */
const pixels = (size: string): number => Number.parseFloat(size) || 0;

/** Fewer pixels than this, and all panels stand below each other. */
const narrowWidth = 640;

/**
 * A dashboard whose panels people can move and size: with the pointer, with the arrow keys on a handle, and with the menu of
 * each panel. For a page that people do not arrange use `Grid`.
 */
export function PanelGrid({
  label,
  layout: ownLayout,
  defaultLayout = noPlaces,
  onLayoutChange,
  editable = false,
  variant = 'card',
  children,
  ref,
  ...props
}: PanelGridProps): React.ReactElement {
  const { strings, direction } = useDesign();
  const write = numberFormatter(useLocale());
  const [element, setElement] = useOwnElement(ref);
  const width = useElementWidth(element);
  const isNarrow = width !== null && width < narrowWidth;
  const [layout, setLayout] = useControlled<readonly PanelPlace[]>(ownLayout, defaultLayout, (next) =>
    onLayoutChange?.([...next]),
  );
  // Only what people do to the panel, and not a layout: the app can change the others while they drag.
  const [draft, setDraft] = React.useState<{ id: string; change: PanelChange } | null>(null);
  const [said, setSaid] = React.useState('');
  const stopDrag = React.useRef<(() => void) | null>(null);
  const stepped = React.useRef<HTMLElement | null>(null);
  const panels = React.Children.toArray(children).filter((child) =>
    React.isValidElement<{ id?: string }>(child),
  ) as React.ReactElement<{ id: string }>[];
  const ids = panels.map(({ props: own }) => own.id);
  const known = layout.filter(({ id }) => ids.includes(id));
  // Panels that the app does not show now. They have their place again when they come back.
  const absent = layout.filter(({ id }) => !ids.includes(id));
  const end = Math.max(0, ...known.map(({ row, height }) => row + height));
  const missing = ids
    .filter((id) => !known.some((place) => place.id === id))
    .map((id, index) => ({ id, column: 0, row: end + index * 4, width: Math.ceil(columns / 2), height: 4 }));
  const settled = settleLayout([...known, ...missing], columns);
  const shown = draft ? placePanel(settled, draft.id, draft.change, columns) : settled;
  // A drag takes seconds, and the function that it began with knows an old state of the app.
  const latest = React.useRef({ settled, absent, setLayout });
  // The order of the elements is the order that people see, so that Tab goes the same way. Not during a drag: an element that
  // gets another place in the page loses the pointer. It keeps the focus: React sees to that.
  const order = new Map(inOrder(settled).map(({ id }, index) => [id, index]));
  const sorted = panels.toSorted((one, other) => order.get(one.props.id)! - order.get(other.props.id)!);

  React.useEffect(() => () => stopDrag.current?.(), []);
  // The keys can move a panel out of the window, and then people would not see where they are.
  React.useLayoutEffect(() => {
    latest.current = { settled, absent, setLayout };
    stepped.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    stepped.current = null;
  });

  const tell = (next: readonly PanelPlace[], id: string, name: string): void => {
    const place = next.find((one) => one.id === id);
    if (!place) return;
    setSaid(
      fill(strings.panelPlace, {
        name,
        column: write.format(place.column + 1),
        row: write.format(place.row + 1),
        width: write.format(place.width),
        height: write.format(place.height),
      }),
    );
  };

  const context: PanelGridContextValue = {
    placeOf: (id) => shown.find((place) => place.id === id),
    editable,
    narrow: isNarrow,
    dragged: draft?.id ?? null,
    step(id, name, step, panel) {
      const isMirrored = direction === 'rtl';
      const real = isMirrored && step === 'left' ? 'right' : isMirrored && step === 'right' ? 'left' : step;
      const next = stepPanel(settled, id, real, columns);
      tell(next, id, name);
      if (next === settled) return;
      stepped.current = panel;
      setLayout([...next, ...absent]);
    },
    startDrag(id, name, kind, event) {
      const start = settled.find((place) => place.id === id);
      const panel = event.currentTarget.closest<HTMLElement>('[data-slot="panel"]');
      if (!start || !panel || !element || event.button !== 0 || isNarrow) return;
      stopDrag.current?.();
      const target = event.currentTarget;
      const { columnGap, rowGap, paddingLeft, paddingRight } = getComputedStyle(element);
      const column = (element.clientWidth - pixels(paddingLeft) - pixels(paddingRight) + pixels(columnGap)) / columns;
      const row = (panel.getBoundingClientRect().height + pixels(rowGap)) / start.height;
      const { pointerId } = event;
      /** In the board and not in the window: people can turn the wheel while they drag. */
      const placeOf = ({ clientX, clientY }: { clientX: number; clientY: number }): { x: number; y: number } => {
        const { left, top } = element.getBoundingClientRect();
        return { x: clientX - left, y: clientY - top };
      };
      const from = placeOf(event);
      let change: PanelChange = {};
      const move = (to: PointerEvent): void => {
        if (to.pointerId !== pointerId) return;
        const at = placeOf(to);
        const across = Math.round((at.x - from.x) / column) * (direction === 'rtl' ? -1 : 1);
        const down = Math.round((at.y - from.y) / row);
        // Back where it began is no change, also when the app has moved it since.
        if (across === 0 && down === 0) change = {};
        else if (kind === 'move') change = { column: start.column + across, row: start.row + down };
        else change = { width: start.width + across, height: start.height + down };
        setDraft({ id, change });
      };
      const finish = (keep: boolean): void => {
        stopDrag.current?.();
        setDraft(null);
        const now = latest.current;
        const next = placePanel(now.settled, id, change, columns);
        if (!keep || !next.some((one) => one.id === id) || sameLayout(next, now.settled)) return;
        tell(next, id, name);
        now.setLayout([...next, ...now.absent]);
      };
      const drop = (up: PointerEvent): void => {
        if (up.pointerId === pointerId) finish(true);
      };
      const cancel = (gone: PointerEvent): void => {
        if (gone.pointerId === pointerId) finish(false);
      };
      const key = (pressed: KeyboardEvent): void => {
        if (pressed.key !== 'Escape') return;
        pressed.preventDefault();
        pressed.stopPropagation();
        finish(false);
      };
      target.setPointerCapture(pointerId);
      // Not on the handle: new data can take its panel away, and then the drag would never end.
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', drop);
      document.addEventListener('pointercancel', cancel);
      document.addEventListener('keydown', key, true);
      stopDrag.current = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', drop);
        document.removeEventListener('pointercancel', cancel);
        document.removeEventListener('keydown', key, true);
        if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
        stopDrag.current = null;
      };
    },
  };

  return (
    <PanelGridContext value={context}>
      <div
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
        role="group"
        {...props}
        ref={setElement}
        aria-label={label}
        data-slot="panel-grid"
        data-variant={variant}
        data-editable={editable ? '' : undefined}
        data-narrow={isNarrow ? '' : undefined}
      >
        {sorted}
        <span data-visually-hidden="" aria-live="polite">
          {said}
        </span>
      </div>
    </PanelGridContext>
  );
}

export interface PanelSectionProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  title: React.ReactNode;
  level?: 2 | 3 | 4 | 5 | 6;
  /** A `PanelGrid` of its own. Panels do not go from one section to another. */
  children?: React.ReactNode;
}

/** A part of a dashboard with a title above it. */
export function PanelSection({ title, level = 2, children, ...props }: PanelSectionProps): React.ReactElement {
  const titleId = React.useId();
  const Title = `h${level}` as const;
  return (
    <section aria-labelledby={hasContent(title) ? titleId : undefined} {...props} data-slot="panel-section">
      {hasContent(title) ? (
        <Title id={titleId} data-slot="panel-section-title">
          {title}
        </Title>
      ) : null}
      {children}
    </section>
  );
}
