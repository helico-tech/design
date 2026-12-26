'use client';

import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import * as React from 'react';
import { type Breadcrumb, Breadcrumbs } from '../breadcrumbs/breadcrumbs';
import { ControlSizeProvider } from '../core/control-size';
import { useControlled } from '../core/use-controlled';
import { useElementWidth } from '../core/use-element-width';
import { useWindowActive } from '../core/use-window-active';
import { DesignScope, useDesign, type WindowState } from '../design/provider';
import type { ShellLayout, ShellPart, ShellRegion, ShellRegionName, ShellRow } from '../design/shell-layout';
import { useResolvedTokens } from '../design/use-resolved-tokens';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { SidebarContext } from '../sidebar/sidebar-context';
import { Toolbar, ToolbarDisplayContext } from '../toolbar/toolbar';
import type { appShellSpec } from './app-shell.spec';
import { PaneResizer } from './pane-resizer';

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
  breadcrumbs?: readonly Breadcrumb[];
  /** A `Sidebar`. */
  sidebar?: React.ReactNode;
  /** `ToolbarButton`s, the main action last. */
  actions?: React.ReactNode;
  /** A `TextField type="search"`. */
  search?: React.ReactNode;
  /** The signed-in person or team. */
  account?: React.ReactNode;
  /** Back and forward inside the app. Shown where the design has no browser chrome of its own to rely on. */
  history?: AppShellHistory;
  /** Details about the selection, beside the content. */
  inspector?: React.ReactNode;
  /** Names the inspector for screen readers and in its drawer. */
  inspectorTitle?: string;
  /** Wide layouts only. On a narrow screen the sidebar is a drawer that starts closed. */
  sidebarOpen?: boolean;
  defaultSidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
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
            <div key={Object.values(row).flat().join(' ')} data-slot="app-shell-row">
              {(['start', 'center', 'end'] as const).map((side) => {
                const present = row[side]?.filter((part) => Boolean(parts[part])) ?? [];
                if (present.length === 0) return null;
                return (
                  <div key={side} data-slot="app-shell-side" data-side={side}>
                    {present.map((part) => (
                      <div key={part} data-slot="app-shell-part" data-part={part}>
                        {parts[part]}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </ToolbarDisplayContext>
      </ControlSizeProvider>
    </Element>
  );
}

/** Parts that stand on the sidebar need another place while there is no sidebar: next to the title. */
function withoutSidebar(layout: ShellLayout): ShellLayout {
  const target = layout.contentBar ? 'contentBar' : 'topBar';
  const region = layout[target];
  const [first, ...rest] = region?.rows ?? [];
  if (!region || !first) return layout;
  const moved = (name: 'sidebarBar' | 'sidebarFooter'): ShellPart[] =>
    layout[name]?.rows.flatMap((row) => [...(row.start ?? []), ...(row.center ?? []), ...(row.end ?? [])]) ?? [];
  const row: ShellRow = {
    ...first,
    start: [...moved('sidebarBar'), ...(first.start ?? [])],
    end: [...(first.end ?? []), ...moved('sidebarFooter')],
  };
  return { ...layout, sidebarBar: undefined, sidebarFooter: undefined, [target]: { ...region, rows: [row, ...rest] } };
}

function Drawer({
  title,
  side,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  side: 'end' | 'start';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}): React.ReactElement {
  const { portal, strings } = useDesign();
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <BaseDialog.Portal container={portal}>
        <BaseDialog.Backdrop data-slot="app-shell-drawer-backdrop" />
        <BaseDialog.Popup data-slot="app-shell-drawer" data-side={side}>
          <div data-slot="app-shell-drawer-bar">
            <BaseDialog.Title data-slot="app-shell-drawer-title" render={<div />}>
              {title}
            </BaseDialog.Title>
            <BaseDialog.Close
              render={<IconButton label={strings.close} icon={<Icon name="close" />} tooltip={false} />}
            />
          </div>
          {children}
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
  const mainRef = React.useRef<HTMLElement>(null);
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

  // A pane that was open beside the content must not turn into a layer that covers it.
  const closeInspector = React.useEffectEvent(() => {
    if (inspectorOpen) setInspectorOpen(false);
  });
  React.useLayoutEffect(() => {
    if (inspectorAsDrawer) closeInspector();
  }, [inspectorAsDrawer]);

  // Closing the sidebar can move its button to another bar, which would drop the focus.
  React.useLayoutEffect(() => {
    if (!toggledByButton.current) return;
    toggledByButton.current = false;
    sidebarToggleRef.current?.focus({ preventScroll: true });
  }, [sidebarOpen]);

  const rail = !sidebarOpen && options.collapsedSidebar === 'rail';
  const sidebarVisible = Boolean(sidebar) && !narrow && (sidebarOpen || rail);
  let layout = narrow ? options.narrow : options.regular;
  if (!sidebar || (!narrow && !sidebarVisible)) layout = withoutSidebar(layout);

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
        {product.name}
      </div>
    ),
    breadcrumbs: breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumbs items={breadcrumbs} /> : null,
    history: history ? (
      <Toolbar label={strings.history}>
        <IconButton
          label={strings.back}
          icon={<Icon name="back" />}
          disabled={!history.onBack}
          onClick={history.onBack}
        />
        <IconButton
          label={strings.forward}
          icon={<Icon name="forward" />}
          disabled={!history.onForward}
          onClick={history.onForward}
        />
      </Toolbar>
    ) : null,
    inspectorToggle: inspector ? (
      <IconButton
        label={inspectorOpen ? strings.hideDetails : strings.showDetails}
        icon={<Icon name="inspector" />}
        aria-expanded={inspectorOpen}
        onClick={() => setInspectorOpen(!inspectorOpen)}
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
        <h1 data-slot="app-shell-title">{title}</h1>
        {subtitle ? <div data-slot="app-shell-subtitle">{subtitle}</div> : null}
      </>
    ),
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
          mainRef.current?.focus();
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
              <div data-slot="app-shell-pane-scroll">
                <SidebarContext value={{ rail }}>{sidebar}</SidebarContext>
              </div>
              {region('sidebarFooter')}
            </div>
            {sidebarOpen ? (
              <PaneResizer
                label={strings.resizeSidebar}
                side="start"
                width={widths.sidebar ?? defaults?.['sidebar-width'] ?? options.sidebarRange[0]}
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
              <main id={mainId} ref={mainRef} tabIndex={-1} data-slot="app-shell-main" data-content={content}>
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
                  <PaneResizer
                    label={strings.resizeDetails}
                    side="end"
                    width={widths.inspector ?? defaults?.['inspector-width'] ?? options.inspectorRange[0]}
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
                  <div data-slot="app-shell-pane-scroll">
                    <ControlSizeProvider size="sm">{inspector}</ControlSizeProvider>
                  </div>
                </aside>
              </>
            ) : null}
          </div>
        </div>
      </div>
      {sidebar && narrow ? (
        <Drawer title={product.name} side="start" open={sidebarDrawerOpen} onOpenChange={setSidebarDrawerOpen}>
          <div data-slot="app-shell-pane-scroll">
            <SidebarContext value={{ rail: false, onChoose: () => setSidebarDrawerOpen(false) }}>
              {sidebar}
            </SidebarContext>
          </div>
          {region('sidebarFooter')}
        </Drawer>
      ) : null}
      {inspector && inspectorAsDrawer ? (
        <Drawer
          title={inspectorTitle ?? strings.details}
          side="end"
          open={inspectorOpen}
          onOpenChange={setInspectorOpen}
        >
          <div data-slot="app-shell-pane-scroll">{inspector}</div>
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
