'use client';

import * as React from 'react';
import { hasContent } from '../core/has-content';
import { fill } from '../core/locale';
import { PanelToolsContext } from '../core/panel-tools';
import { ScrollPart } from '../core/scroll-part';
import { useCssVariables } from '../core/use-css-variables';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Menu, MenuItem, MenuSeparator } from '../menu/menu';
import type { PanelStep } from './layout';
import { PanelGridContext } from './panel-grid';

export interface PanelProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The same as in the `layout` of the grid. */
  id: string;
  /** People also hear it in the names of the handles, so it is a string. */
  title: string;
  description?: React.ReactNode;
  /** Beside the title, such as a `Select` for the unit. */
  actions?: React.ReactNode;
  /** `MenuItem`s. The actions to move and size it come below them. */
  menu?: React.ReactNode;
  loading?: boolean;
  /** The place of the title among the headings of the page. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** A chart with `height="fill"` takes the whole panel. */
  children?: React.ReactNode;
}

const moveKeys: Readonly<Partial<Record<string, PanelStep>>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
const sizeKeys: Readonly<Partial<Record<string, PanelStep>>> = {
  ArrowLeft: 'narrower',
  ArrowRight: 'wider',
  ArrowUp: 'lower',
  ArrowDown: 'taller',
};

/** A handle does nothing when people press it, so they must hear which keys do. */
const arrows = Object.keys(moveKeys).join(' ');

/** One subject of a `PanelGrid`, with a title and a menu. Outside a grid it is a `Card` that you want. */
export function Panel({
  id,
  title,
  description,
  actions,
  menu,
  loading = false,
  level = 3,
  children,
  ref,
  ...props
}: PanelProps): React.ReactElement {
  const { strings, direction } = useDesign();
  const grid = React.useContext(PanelGridContext);
  const titleId = React.useId();
  const Title = `h${level}` as const;
  const place = grid?.placeOf(id);
  const own = useCssVariables<HTMLElement>({
    '--ui-panel-column': place ? place.column + 1 : null,
    '--ui-panel-row': place ? place.row + 1 : null,
    '--ui-panel-width': place?.width ?? null,
    '--ui-panel-height': place?.height ?? null,
  });
  React.useImperativeHandle(ref, () => own.ref.current!, [own.ref]);
  // The places are those of a wide window. In one column nobody sees what a change does to them.
  const isEditable = grid !== null && grid.editable && !grid.narrow;
  const [toolsPlace, setToolsPlace] = React.useState<HTMLElement | null>(null);
  const [claims, setClaims] = React.useState(0);
  const claim = React.useCallback(() => {
    setClaims((count) => count + 1);
    return () => setClaims((count) => count - 1);
  }, []);
  const tools = React.useMemo(() => ({ place: toolsPlace, claim }), [toolsPlace, claim]);
  const name = (words: string): string => fill(words, { name: title });
  const step = (to: PanelStep): void => grid?.step(id, title, to, own.ref.current);
  const item = (to: PanelStep, words: string): React.ReactElement => (
    <MenuItem onClick={() => step(to)}>{words}</MenuItem>
  );
  const keys =
    (steps: typeof moveKeys) =>
    (event: React.KeyboardEvent): void => {
      let to = event.altKey || event.ctrlKey || event.metaKey ? undefined : steps[event.key];
      if (!to) return;
      // The edge that moves is at the other side.
      if (direction === 'rtl' && (to === 'wider' || to === 'narrower')) to = to === 'wider' ? 'narrower' : 'wider';
      event.preventDefault();
      step(to);
    };
  return (
    <section
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
      {...props}
      ref={own.ref}
      style={{ ...own.style, ...props.style }}
      data-slot="panel"
      data-loading={loading ? '' : undefined}
      data-dragging={grid?.dragged === id ? '' : undefined}
    >
      <div data-slot="panel-header">
        {isEditable ? (
          <button
            type="button"
            aria-label={name(strings.panelMove)}
            aria-keyshortcuts={arrows}
            onKeyDown={keys(moveKeys)}
            onPointerDown={(event) => grid?.startDrag(id, title, 'move', event)}
            data-slot="panel-handle"
          >
            <Icon name="grip" />
          </button>
        ) : null}
        <Title id={titleId} data-slot="panel-title">
          {title}
        </Title>
        {hasContent(description) ? <div data-slot="panel-description">{description}</div> : null}
        {claims > 0 || hasContent(actions) || hasContent(menu) || isEditable ? (
          <div data-slot="panel-actions">
            {/* First, so that a number in the actions ends above the end of the chart. */}
            {claims > 0 ? <span ref={setToolsPlace} data-slot="panel-tools" /> : null}
            {actions}
            {hasContent(menu) || isEditable ? (
              <Menu
                align="end"
                trigger={<IconButton size="sm" label={name(strings.panelMenu)} icon={<Icon name="more" />} />}
              >
                {menu}
                {hasContent(menu) && isEditable ? <MenuSeparator /> : null}
                {isEditable ? item('up', strings.panelMoveUp) : null}
                {isEditable ? item('down', strings.panelMoveDown) : null}
                {isEditable ? (
                  <>
                    {item('left', strings.panelMoveLeft)}
                    {item('right', strings.panelMoveRight)}
                    <MenuSeparator />
                    {item('wider', strings.panelWider)}
                    {item('narrower', strings.panelNarrower)}
                    {item('taller', strings.panelTaller)}
                    {item('lower', strings.panelLower)}
                  </>
                ) : null}
              </Menu>
            ) : null}
          </div>
        ) : null}
      </div>
      <ScrollPart slot="panel-body">
        <PanelToolsContext value={tools}>{children}</PanelToolsContext>
      </ScrollPart>
      {isEditable ? (
        <button
          type="button"
          aria-label={name(strings.panelResize)}
          aria-keyshortcuts={arrows}
          onKeyDown={keys(sizeKeys)}
          onPointerDown={(event) => grid?.startDrag(id, title, 'size', event)}
          data-slot="panel-resize"
        />
      ) : null}
    </section>
  );
}
