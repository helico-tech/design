'use client';

import { CSPProvider } from '@base-ui/react/csp-provider';
import { DirectionProvider } from '@base-ui/react/direction-provider';
import { Tooltip } from '@base-ui/react/tooltip';
import * as React from 'react';
import { createPortal } from 'react-dom';
import { DesignBoundary } from '../core/boundaries';
import type { Platform } from '../core/keys';
import type { DesignDefinition, Density } from './definition';
import { englishStrings, type UiStrings } from './strings';
import type { CategoryName } from './tokens';

export type Accent = CategoryName | 'default';
export type Direction = 'ltr' | 'rtl';
export type Scheme = 'dark' | 'light' | 'system';
export type Transparency = 'full' | 'reduced';
export type WindowState = 'active' | 'inactive';

/** The settings that a scope passes on. Each scope repeats all of them on its element. */
export interface DesignSettings {
  design: DesignDefinition;
  scheme: Scheme;
  density: Density;
  accent: Accent;
  direction: Direction;
  transparency: Transparency;
  windowState: WindowState;
  strings: UiStrings;
  /** `undefined` follows the browser. */
  locale: string | undefined;
  timeZone: string | undefined;
  /** `undefined` asks the browser. */
  platform: Platform | undefined;
}

interface DesignContextValue extends DesignSettings {
  /** The element with the attributes. Tokens are read here. */
  scope: HTMLElement | null;
  /** Where popups of this scope are mounted. */
  portal: HTMLElement | null;
}

const DesignContext = React.createContext<DesignContextValue | null>(null);

/** Settings, scope element and portal of the nearest scope. For components in `ui`; pages must not read the design. */
export function useDesign(): DesignContextValue {
  const context = React.useContext(DesignContext);
  if (!context) throw new Error('Components from @helico-tech/ui need a <DesignProvider design={...}> around them.');
  return context;
}

function scopeAttributes(settings: DesignSettings): Record<`data-${string}`, string | undefined> {
  return {
    ...settings.design.attributes,
    'data-design': settings.design.id,
    'data-scheme': settings.scheme,
    'data-density': settings.density,
    'data-accent': settings.accent,
    'data-transparency': settings.transparency,
    'data-window': settings.windowState,
  };
}

function useMirrorOnDocument(enabled: boolean, settings: DesignSettings): void {
  const attributes = JSON.stringify({ ...scopeAttributes(settings), dir: settings.direction });
  React.useLayoutEffect(() => {
    if (!enabled) return;
    const element = document.documentElement;
    const entries = Object.entries(JSON.parse(attributes) as Record<string, string>);
    const before = entries.map(([name]) => [name, element.getAttribute(name)] as const);
    for (const [name, value] of entries) element.setAttribute(name, value);
    return () => {
      for (const [name, value] of before) {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }
    };
  }, [enabled, attributes]);
}

export interface DesignScopeProps extends React.ComponentProps<'div'> {
  settings: DesignSettings;
  slot: string;
  /** Has its own portal, so popups and fixed layers stay inside this element. */
  contained?: boolean;
  onScopeElement?: (element: HTMLElement | null) => void;
}

/** How Base UI marks the element around a mounted popup. */
const baseUiPortal = 'data-base-ui-portal';

/**
 * One element with the design attributes. A nested scope mounts its popups in the outermost portal, inside a copy of
 * its attributes: they keep the look of the scope and are not clipped by a scrolling parent.
 *
 * A scope inside a dialog mounts them next to that dialog, marked as a portal of its own. Everything else is hidden from
 * screen readers while the dialog is open.
 */
export function DesignScope({
  settings,
  slot,
  contained = false,
  onScopeElement,
  children,
  ...props
}: DesignScopeProps): React.ReactElement {
  const parent = React.useContext(DesignContext);
  const [scope, setScope] = React.useState<HTMLElement | null>(null);
  const [portal, setPortal] = React.useState<HTMLElement | null>(null);
  const ownsPortal = parent === null || contained;
  const otherDesign = parent !== null && parent.design.id !== settings.design.id;
  const attributes = scopeAttributes(settings);
  const { delay } = settings.design.options.tooltip;

  const refScope = (element: HTMLDivElement | null): void => {
    setScope(element);
    onScopeElement?.(element);
  };

  let portalElement: React.ReactNode = null;
  if (ownsPortal) {
    portalElement = <div data-slot="portal-root" ref={setPortal} />;
  } else if (scope && parent.portal) {
    portalElement = createPortal(
      <div
        {...attributes}
        {...{ [baseUiPortal]: '' }}
        dir={settings.direction}
        data-slot="portal-scope"
        ref={setPortal}
      />,
      scope?.closest(`[${baseUiPortal}]`) ?? parent.portal,
    );
  }

  return (
    <CSPProvider disableStyleElements>
      <DirectionProvider direction={settings.direction}>
        <Tooltip.Provider delay={delay}>
          <DesignContext value={{ ...settings, scope, portal }}>
            <div
              dir={settings.direction}
              {...props}
              {...attributes}
              data-contained={contained ? '' : undefined}
              data-slot={slot}
              ref={refScope}
            >
              {otherDesign ? <DesignBoundary>{children}</DesignBoundary> : children}
              {portalElement}
            </div>
          </DesignContext>
        </Tooltip.Provider>
      </DirectionProvider>
    </CSPProvider>
  );
}

export interface DesignProviderProps extends Omit<React.ComponentProps<'div'>, 'dir' | 'ref'> {
  /** Required on the outermost provider. A nested one inherits it. */
  design?: DesignDefinition;
  /**
   * Only sets `color-scheme`. `system` follows the page: the browser setting with `root`, and otherwise the
   * `color-scheme` that the app itself gives to the elements around it.
   */
  scheme?: Scheme;
  density?: Density;
  /** A category colour instead of the design's own accent, for example the colour of the open list. */
  accent?: Accent;
  direction?: Direction;
  /** `reduced` makes blurred sidebars and menus opaque. Safari has no media query for this. */
  transparency?: Transparency;
  strings?: Partial<UiStrings>;
  /**
   * Language for numbers and times, such as `nl-NL`. Without it they follow the browser. Give it when a server makes the
   * HTML, because a server does not know the browser and writes them in English until React has started.
   */
  locale?: string;
  /** Such as `Europe/Amsterdam`. Without it times are those of the computer that shows them. */
  timeZone?: string;
  /**
   * Whose keys a `Kbd` shows. Without it the component asks the browser. Give it when a server makes the HTML and knows it
   * from the request, or the place of the keys stays empty until React has started.
   */
  platform?: Platform;
  /** Also puts the attributes on `<html>`, for the page background and native scrollbars. Use it once per app. */
  root?: boolean;
  /** Keeps dialogs, menus and other layers inside this element. For previews and side by side views. */
  contained?: boolean;
}

/**
 * Puts everything inside it in one design. Nest it to change only the scheme, accent, density or direction of a part
 * of the page, or even its design: popups opened from that part follow.
 */
export function DesignProvider({
  design,
  scheme,
  density,
  accent,
  direction,
  transparency,
  strings,
  locale,
  timeZone,
  platform,
  root = false,
  contained = false,
  ...props
}: DesignProviderProps): React.ReactElement {
  const parent = React.useContext(DesignContext);
  const activeDesign = design ?? parent?.design;
  if (!activeDesign) throw new Error('The outermost <DesignProvider> needs a design.');

  const settings: DesignSettings = {
    design: activeDesign,
    scheme: scheme ?? parent?.scheme ?? 'system',
    // Another design brings its own default density and accent.
    density: density ?? (design ? undefined : parent?.density) ?? activeDesign.options.density,
    accent: accent ?? (design ? undefined : parent?.accent) ?? 'default',
    direction: direction ?? parent?.direction ?? 'ltr',
    transparency: transparency ?? parent?.transparency ?? 'full',
    windowState: parent?.windowState ?? 'active',
    strings: { ...englishStrings, ...parent?.strings, ...strings },
    locale: locale ?? parent?.locale,
    timeZone: timeZone ?? parent?.timeZone,
    platform: platform ?? parent?.platform,
  };
  useMirrorOnDocument(root, settings);

  // A scope that changes the ground must paint it: a dark panel in a light page, or another design.
  const painted = parent === null || contained || design !== undefined || scheme !== undefined;
  return (
    <DesignScope
      {...props}
      settings={settings}
      slot="design-root"
      contained={contained}
      data-painted={painted ? '' : undefined}
    />
  );
}
