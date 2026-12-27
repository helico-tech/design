'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import * as React from 'react';
import { type Breadcrumb, Breadcrumbs } from '../breadcrumbs/breadcrumbs';
import { LayerBoundary } from '../core/boundaries';
import { Divider } from '../core/divider';
import { ControlSizeProvider } from '../core/control-size';
import { createRoom, isCut, type Room, RoomContext } from '../core/room';
import { useControlled } from '../core/use-controlled';
import { useElementWidth } from '../core/use-element-width';
import { useScrollTabStop } from '../core/use-scroll-tab-stop';
import { useWindowActive } from '../core/use-window-active';
import { DesignScope, useDesign, type WindowState } from '../design/provider';
import {
  type ShellPart,
  type ShellRegion,
  type ShellRegionName,
  type ShellRow,
  withoutSidebar,
} from '../design/shell-layout';
import { useResolvedTokens } from '../design/use-resolved-tokens';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { SidebarContext } from '../sidebar/sidebar-context';
import { Toolbar, ToolbarButton } from '../toolbar/toolbar';
import { ToolbarDisplayContext } from '../toolbar/toolbar-context';
import type { appShellSpec } from './app-shell.spec';

/** Below this width the sidebar is a drawer. */
const narrowWidth = 700;
/** Below this width the inspector is a drawer, because sidebar and inspector together leave too little content. */
const inspectorDrawerWidth = 1000;

export interface AppShellHistory {
  onBack?: () => void;
  onForward?: () => void;
}

export interface AppShellProps {
  /** Name and mark of the app. The web shows it in the top bar; a Mac window never shows the name of its own app. */
  product: { name: string; icon?: React.ReactNode };
  /** Name of the page. Under 15 characters fits everywhere. */
  title: string;
  subtitle?: React.ReactNode;
  /** Always the whole path, with this page at the end. The design decides whether the path repeats the title. */
  breadcrumbs?: readonly Breadcrumb[];
  /** A `Sidebar`. */
  sidebar?: React.ReactNode;
  /** `ToolbarButton`s, the main action last. What does not fit beside the title goes into a menu. */
  actions?: React.ReactNode;
  /** Other ways to look at the same page, for example "Plan" and "Log". A `Toolbar` with toggles, until there are `Tabs`. */
  views?: React.ReactNode;
  /**
   * `ToolbarButton`s that change how the page shows its data, such as a filter or the order. What people do with the page
   * goes in `actions`.
   */
  viewActions?: React.ReactNode;
  /** A `TextField type="search"`. */
  search?: React.ReactNode;
  /** The signed-in person or team. */
  account?: React.ReactNode;
  /** Back and forward inside the app. Shown where the design has no browser chrome of its own to rely on. */
  history?: AppShellHistory;
  /** Details about the selection, beside the content. */
  inspector?: React.ReactNode;
  /**
   * Names the inspector for screen readers and in its drawer. Name the selected thing in it: on a small screen the drawer
   * opens again for another one.
   */
  inspectorTitle?: string;
  /** Wide layouts only. On a narrow screen the sidebar is a drawer that starts closed. */
  sidebarOpen?: boolean;
  defaultSidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
  /** On a small screen a drawer that is open from the start, or from a wider window, waits until people ask for it. */
  inspectorOpen?: boolean;
  defaultInspectorOpen?: boolean;
  onInspectorOpenChange?: (open: boolean) => void;
  /** `page` scrolls with padding. `flush` gives the content the whole area, for grids and canvases. */
  content?: (typeof appShellSpec.axes.content)[number];
  /** Follows the browser window. Set it only for screenshots and previews. */
  windowState?: WindowState;
  children: React.ReactNode;
}

type Parts = Record<ShellPart, React.ReactNode>;

function hasPart(row: ShellRow, parts: Parts): boolean {
  return [...(row.start ?? []), ...(row.center ?? []), ...(row.end ?? [])].some((part) => Boolean(parts[part]));
}

function Region({
  name,
  region,
  parts,
}: {
  name: ShellRegionName;
  region: ShellRegion | undefined;
  parts: Parts;
}): React.ReactElement | null {
  const rows = region?.rows.filter((row) => hasPart(row, parts)) ?? [];
  if (!region || rows.length === 0) return null;
  const Element = name === 'topBar' || name === 'contentBar' || name === 'pageHeader' ? 'header' : 'div';
  return (
    <Element data-slot="app-shell-bar" data-region={name}>
      <ControlSizeProvider size={region.controlSize}>
        <ToolbarDisplayContext value={region.toolbarDisplay}>
          {rows.map((row) => (
            <Row key={Object.values(row).flat().join(' ')} row={row} parts={parts} />
          ))}
        </ToolbarDisplayContext>
      </ControlSizeProvider>
    </Element>
  );
}

function Row({ row, parts }: { row: ShellRow; parts: Parts }): React.ReactElement {
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  // The name of the page comes first, so the path and the actions make room for it. View options and views only give way
  // when they have no room themselves, and after the others.
  const rooms = React.useMemo((): Partial<Record<ShellPart, Room>> & { others: Room } => {
    const others = createRoom(element, () => {
      const title = element?.querySelector('[data-slot="app-shell-title"]');
      return title ? isCut(title) : false;
    });
    const own = { ...others, crowded: () => false };
    return { others, viewActions: { ...own, order: 2 }, views: { ...own, order: 3, keepsPressed: true } };
  }, [element]);
  return (
    <div ref={setElement} data-slot="app-shell-row">
      {(['start', 'center', 'end'] as const).map((side) => {
        const present = row[side]?.filter((part) => Boolean(parts[part])) ?? [];
        if (present.length === 0) return null;
        return (
          <div key={side} data-slot="app-shell-side" data-side={side}>
            {present.map((part) => (
              <div key={part} data-slot="app-shell-part" data-part={part}>
                <RoomContext value={rooms[part] ?? rooms.others}>{parts[part]}</RoomContext>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function PaneScroll({ children }: { children: React.ReactNode }): React.ReactElement {
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  const tabStop = useScrollTabStop(element);
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Only when the keyboard could not scroll it otherwise.
    <div ref={setElement} data-slot="app-shell-pane-scroll" tabIndex={tabStop ? 0 : undefined}>
      {children}
    </div>
  );
}

function Drawer({
  title,
  side,
  narrow,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  side: 'end' | 'start';
  /** Whether the frame around it is narrow. The inspector is a drawer in a frame of middle width too. */
  narrow: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}): React.ReactElement {
  const { portal, strings } = useDesign();
  const dataNarrow = narrow ? '' : undefined;
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <BaseDialog.Portal container={portal}>
        <BaseDialog.Backdrop data-slot="app-shell-drawer-backdrop" data-narrow={dataNarrow} />
        <BaseDialog.Popup data-slot="app-shell-drawer" data-side={side} data-narrow={dataNarrow}>
          <div data-slot="app-shell-drawer-bar">
            <BaseDialog.Title data-slot="app-shell-drawer-title" render={<div />}>
              {title}
            </BaseDialog.Title>
            <BaseDialog.Close
              render={<IconButton label={strings.close} icon={<Icon name="close" />} tooltip={false} />}
            />
          </div>
          <LayerBoundary>{children}</LayerBoundary>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

interface PaneWidths {
  sidebar: number | null;
  inspector: number | null;
}

interface FrameProps extends Omit<AppShellProps, 'windowState'> {
  width: number | null;
  widths: PaneWidths;
  onWidthsChange: (widths: PaneWidths) => void;
  onDraggingChange: (dragging: boolean) => void;
}

function Frame({
  product,
  title,
  subtitle,
  breadcrumbs,
  sidebar,
  actions,
  views,
  viewActions,
  search,
  account,
  history,
  inspector,
  inspectorTitle,
  sidebarOpen: sidebarOpenProp,
  defaultSidebarOpen = true,
  onSidebarOpenChange,
  inspectorOpen: inspectorOpenProp,
  defaultInspectorOpen = false,
  onInspectorOpenChange,
  content = 'page',
  children,
  width,
  widths,
  onWidthsChange,
  onDraggingChange,
}: FrameProps): React.ReactElement {
  const { design, strings } = useDesign();
  const options = design.options.appShell;
  const defaults = useResolvedTokens(['sidebar-width', 'inspector-width']);
  const mainId = React.useId();
  const [main, setMain] = React.useState<HTMLElement | null>(null);
  const mainTabStop = useScrollTabStop(main);
  const sidebarToggleRef = React.useRef<HTMLElement>(null);
  const toggledByButton = React.useRef(false);

  const narrow = width !== null && width < narrowWidth;
  const inspectorAsDrawer = width !== null && width < inspectorDrawerWidth;
  const [sidebarOpen, setSidebarOpen] = useControlled(sidebarOpenProp, defaultSidebarOpen, onSidebarOpenChange);
  const [sidebarDrawerOpen, setSidebarDrawerOpen] = React.useState(false);
  const [inspectorOpen, setInspectorOpen] = useControlled(
    inspectorOpenProp,
    defaultInspectorOpen,
    onInspectorOpenChange,
  );

  // Beside the content an open pane is part of the page, but as a drawer it covers the page. So it waits until people ask
  // for it, or choose something else to see details of. The parent still hears "open": it may keep the selection in there.
  const place = inspectorAsDrawer ? 'drawer' : 'beside';
  const subject = `${inspectorOpen} ${inspectorTitle ?? ''}`;
  const [seen, setSeen] = React.useState<{ place: 'beside' | 'drawer' | null; subject: string }>({
    place: null,
    subject,
  });
  const [inspectorWaits, setInspectorWaits] = React.useState(false);
  if (width !== null && (seen.place !== place || seen.subject !== subject)) {
    setSeen({ place, subject });
    setInspectorWaits(place === 'drawer' && seen.place !== 'drawer');
  }
  const inspectorShown = inspectorOpen && !inspectorWaits;
  const showInspector = (open: boolean): void => {
    setInspectorWaits(false);
    setInspectorOpen(open);
  };

  // Closing the sidebar can move its button to another bar, which would drop the focus.
  React.useLayoutEffect(() => {
    if (!toggledByButton.current) return;
    toggledByButton.current = false;
    sidebarToggleRef.current?.focus({ preventScroll: true });
  }, [sidebarOpen]);

  const rail = !sidebarOpen && options.collapsedSidebar === 'rail';
  const sidebarVisible = Boolean(sidebar) && !narrow && (sidebarOpen || rail);
  let layout = narrow ? options.narrow : options.regular;
  if (!narrow && !sidebarVisible) layout = options.closed ?? withoutSidebar(layout, 'closed');
  else if (!sidebar) layout = withoutSidebar(layout, 'narrow');

  // The last level is this page. A path may stop before it, and then the title says that it is the open one.
  const titleEndsPath = options.breadcrumbs === 'parents' && Boolean(breadcrumbs?.length);
  const path = (titleEndsPath ? breadcrumbs?.slice(0, -1) : breadcrumbs) ?? [];
  const sidebarExpanded = narrow ? sidebarDrawerOpen : sidebarOpen;
  const parts: Parts = {
    account,
    actions: actions ? <Toolbar label={title}>{actions}</Toolbar> : null,
    brand: (
      <div data-slot="app-shell-brand">
        {product.icon ? (
          <span data-slot="app-shell-brand-icon" aria-hidden="true">
            {product.icon}
          </span>
        ) : null}
        <span data-slot="app-shell-brand-name">{product.name}</span>
      </div>
    ),
    breadcrumbs: path.length > 0 ? <Breadcrumbs items={path} endsWithCurrent={!titleEndsPath} /> : null,
    history: history ? (
      <RoomContext value={null}>
        <Toolbar label={strings.history} display="icon">
          <ToolbarButton icon={<Icon name="back" />} disabled={!history.onBack} onClick={() => history.onBack?.()}>
            {strings.back}
          </ToolbarButton>
          <ToolbarButton
            icon={<Icon name="forward" />}
            disabled={!history.onForward}
            onClick={() => history.onForward?.()}
          >
            {strings.forward}
          </ToolbarButton>
        </Toolbar>
      </RoomContext>
    ) : null,
    inspectorToggle: inspector ? (
      <IconButton
        label={inspectorShown ? strings.hideDetails : strings.showDetails}
        icon={<Icon name="inspector" />}
        aria-expanded={inspectorShown}
        onClick={() => showInspector(!inspectorShown)}
      />
    ) : null,
    search: search ? <search>{search}</search> : null,
    sidebarToggle: sidebar ? (
      <IconButton
        ref={sidebarToggleRef}
        label={sidebarExpanded ? strings.hideSidebar : strings.showSidebar}
        icon={<Icon name={narrow ? 'menu' : 'sidebar'} />}
        aria-expanded={sidebarExpanded}
        onClick={() => {
          if (narrow) {
            setSidebarDrawerOpen(true);
            return;
          }
          toggledByButton.current = true;
          setSidebarOpen(!sidebarOpen);
        }}
      />
    ) : null,
    title: (
      <>
        <h1 data-slot="app-shell-title" aria-current={titleEndsPath ? 'page' : undefined}>
          {title}
        </h1>
        {subtitle ? <div data-slot="app-shell-subtitle">{subtitle}</div> : null}
      </>
    ),
    viewActions: viewActions ? <Toolbar label={strings.viewOptions}>{viewActions}</Toolbar> : null,
    views,
  };

  const region = (name: ShellRegionName): React.ReactElement => (
    <Region name={name} region={layout[name]} parts={parts} />
  );
  let paneState: 'closed' | 'open' | 'rail' = 'open';
  if (!sidebarOpen) paneState = rail ? 'rail' : 'closed';

  return (
    <>
      <a
        href={`#${mainId}`}
        data-slot="app-shell-skip-link"
        onClick={(event) => {
          event.preventDefault();
          main?.focus();
        }}
      >
        {strings.skipToContent}
      </a>
      {region('topBar')}
      <div data-slot="app-shell-body">
        {sidebar && !narrow ? (
          <>
            <div data-slot="app-shell-pane" data-pane="sidebar" data-state={paneState} inert={paneState === 'closed'}>
              {region('sidebarBar')}
              <PaneScroll>
                <SidebarContext value={{ rail }}>{sidebar}</SidebarContext>
              </PaneScroll>
              {region('sidebarFooter')}
            </div>
            {sidebarOpen ? (
              <Divider
                slot="app-shell-resizer"
                label={strings.resizeSidebar}
                side="start"
                size={widths.sidebar ?? defaults?.['sidebar-width'] ?? options.sidebarRange[0]}
                range={options.sidebarRange}
                onResize={(next) => onWidthsChange({ ...widths, sidebar: next })}
                onDraggingChange={onDraggingChange}
              />
            ) : null}
          </>
        ) : null}
        <div data-slot="app-shell-column">
          {region('contentBar')}
          <div data-slot="app-shell-split">
            <div data-slot="app-shell-center">
              <main
                id={mainId}
                ref={setMain}
                // The skip link needs to focus it, and the keyboard to scroll it.
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={mainTabStop ? 0 : -1}
                data-slot="app-shell-main"
                data-content={content}
              >
                {region('pageHeader')}
                <div data-slot="app-shell-content" data-content={content}>
                  {children}
                </div>
              </main>
              {region('contentFooter')}
            </div>
            {inspector && !inspectorAsDrawer ? (
              <>
                {inspectorOpen ? (
                  <Divider
                    slot="app-shell-resizer"
                    label={strings.resizeDetails}
                    side="end"
                    size={widths.inspector ?? defaults?.['inspector-width'] ?? options.inspectorRange[0]}
                    range={options.inspectorRange}
                    onResize={(next) => onWidthsChange({ ...widths, inspector: next })}
                    onDraggingChange={onDraggingChange}
                  />
                ) : null}
                <aside
                  aria-label={inspectorTitle ?? strings.details}
                  data-slot="app-shell-pane"
                  data-pane="inspector"
                  data-state={inspectorOpen ? 'open' : 'closed'}
                  inert={!inspectorOpen}
                >
                  <PaneScroll>
                    <ControlSizeProvider size="sm">{inspector}</ControlSizeProvider>
                  </PaneScroll>
                </aside>
              </>
            ) : null}
          </div>
        </div>
      </div>
      {sidebar && narrow ? (
        <Drawer
          title={product.name}
          side="start"
          narrow={narrow}
          open={sidebarDrawerOpen}
          onOpenChange={setSidebarDrawerOpen}
        >
          <PaneScroll>
            <SidebarContext value={{ rail: false, onChoose: () => setSidebarDrawerOpen(false) }}>
              {sidebar}
            </SidebarContext>
          </PaneScroll>
          {region('sidebarFooter')}
        </Drawer>
      ) : null}
      {inspector && inspectorAsDrawer ? (
        <Drawer
          title={inspectorTitle ?? strings.details}
          side="end"
          narrow={narrow}
          open={inspectorShown}
          onOpenChange={showInspector}
        >
          <PaneScroll>{inspector}</PaneScroll>
        </Drawer>
      ) : null}
    </>
  );
}

/**
 * The frame of an app: navigation, bars, content and an inspector. The app says what there is; the design decides where
 * it goes. The same source is a window with one toolbar on a Mac and a console with a top bar and page header on the
 * web. It fills the browser window, or its `contained` provider.
 */
export function AppShell({ windowState, ...props }: AppShellProps): React.ReactElement {
  const settings = useDesign();
  const windowActive = useWindowActive();
  const [element, setElement] = React.useState<HTMLElement | null>(null);
  const width = useElementWidth(element);
  const [widths, setWidths] = React.useState<PaneWidths>({ sidebar: null, inspector: null });
  const [dragging, setDragging] = React.useState(false);

  const style = {
    ...(widths.sidebar === null ? {} : { '--ui-sidebar-width': `${widths.sidebar}px` }),
    ...(widths.inspector === null ? {} : { '--ui-inspector-width': `${widths.inspector}px` }),
  } as React.CSSProperties;

  return (
    <DesignScope
      settings={{ ...settings, windowState: windowState ?? (windowActive ? 'active' : 'inactive') }}
      slot="app-shell"
      style={style}
      data-narrow={width !== null && width < narrowWidth ? '' : undefined}
      data-dragging={dragging ? '' : undefined}
      onScopeElement={setElement}
    >
      <Frame {...props} width={width} widths={widths} onWidthsChange={setWidths} onDraggingChange={setDragging} />
    </DesignScope>
  );
}
