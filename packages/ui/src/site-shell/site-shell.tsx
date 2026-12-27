'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { Button, type ButtonProps } from '../button/button';
import { tabStops } from '../core/focus';
import { hasContent } from '../core/has-content';
import { useDesign } from '../design/provider';
import { Drawer } from '../drawer/drawer';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';

interface SiteLinkBase {
  /** For routers: `render={<Link to="/ships" />}`. */
  render?: useRender.ComponentProps<'a'>['render'];
  href?: string;
}

export interface SiteLink extends SiteLinkBase {
  label: string;
  /** The part of the site that is open. */
  current?: boolean;
}

export interface SiteBrand extends SiteLinkBase {
  name: string;
  logo?: React.ReactNode;
}

export interface SiteHeading {
  /** The `id` of the heading on the page. */
  id: string;
  label: string;
  level?: 2 | 3;
}

export interface SiteAside {
  /** What stands there, for example "Filters". */
  title: string;
  children: React.ReactNode;
  /** Buttons under it in the drawer, such as a `DrawerClose` with "Show 48 results". */
  footer?: React.ReactNode;
}

export interface SiteShellProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** The name of the site, and the way to its first page. */
  brand: SiteBrand;
  /** Up to about six. On a phone they go in a menu. */
  nav?: readonly SiteLink[];
  /** At the end of the header, such as a search or one `Button`. */
  actions?: React.ReactNode;
  /**
   * Controls for the page, such as filters. They stand before it when there is room, and else in a drawer. Then a
   * `SiteAsideTrigger` in the page is the way to them.
   */
  aside?: SiteAside;
  /** The headings of a long page. They stand beside the text when there is room, and else not at all. */
  contents?: readonly SiteHeading[];
  /** Links and facts at the bottom of every page. */
  footer?: React.ReactNode;
  /** One short line at the end, such as who made the site and when. */
  note?: React.ReactNode;
  /** Keeps the header in view. On a phone it takes a part of a small screen, so think first. */
  sticky?: boolean;
  /** The page itself. Put its width in a `Container`. */
  children: React.ReactNode;
}

function SiteAnchor({ render, own, ...props }: SiteLinkBase & { own: Record<string, unknown> }): React.ReactElement {
  return useRender({ defaultTagName: 'a', render, props: mergeProps<'a'>(own, props) });
}

interface SiteLinksProps {
  links: readonly SiteLink[];
  /** After a press that opens the page here, and not in a new tab. */
  onFollow?: () => void;
}

const opensHere = ({ button, metaKey, ctrlKey, shiftKey, altKey }: React.MouseEvent): boolean =>
  button === 0 && !metaKey && !ctrlKey && !shiftKey && !altKey;

function SiteLinks({ links, onFollow }: SiteLinksProps): React.ReactNode {
  return links.map(({ label, current, ...link }) => (
    <li key={label}>
      <SiteAnchor
        {...link}
        own={{
          'data-slot': 'site-shell-link',
          'data-selected': current ? '' : undefined,
          'aria-current': current ? 'page' : undefined,
          onClick: onFollow && ((event: React.MouseEvent) => (opensHere(event) ? onFollow() : undefined)),
          children: label,
        }}
      />
    </li>
  ));
}

const AsideContext = React.createContext<((open: boolean) => void) | null>(null);

/** A button that opens the `aside` of the `SiteShell`. It only shows when that has no room of its own. */
export function SiteAsideTrigger(props: ButtonProps): React.ReactElement {
  const open = React.use(AsideContext);
  if (!open) throw new Error('SiteAsideTrigger only works in a SiteShell.');
  return (
    <div data-slot="site-shell-aside-trigger">
      <Button
        aria-haspopup="dialog"
        {...props}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) open(true);
        }}
      />
    </div>
  );
}

const noLinks: readonly SiteLink[] = [];
const noHeadings: readonly SiteHeading[] = [];

/**
 * The heading that people read under: the last one that is above the upper third of the window. At the end of the page it
 * is the last one, because a short last chapter never comes so far up.
 */
function useCurrentHeading(headings: readonly SiteHeading[]): string | undefined {
  const [current, setCurrent] = React.useState<string>();
  const ids = headings.map(({ id }) => id).join('\n');
  React.useEffect(() => {
    if (ids === '') return;
    let frame = 0;
    const update = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { scrollTop, scrollHeight, clientHeight } = document.scrollingElement ?? document.documentElement;
        const isAtEnd = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2;
        const line = isAtEnd ? window.innerHeight : window.innerHeight / 3;
        const above = ids
          .split('\n')
          .filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
        setCurrent(above.at(-1));
      });
    };
    update();
    // Captured, because the page can also scroll in an element, as in a preview.
    document.addEventListener('scroll', update, { capture: true, passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
    };
  }, [ids]);
  return current;
}

/**
 * How high a header is that stays in view, for what must not be under it: a heading that a link goes to, a field that gets
 * the focus and the list of headings. A design decides the height, and long words can make it two lines.
 */
function useHeaderSize(header: HTMLElement | null, sticky: boolean): void {
  React.useLayoutEffect(() => {
    const shell = header?.parentElement;
    if (!sticky || !header || !shell) return;
    const update = (): void => shell.style.setProperty('--ui-site-header-size', `${header.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => {
      observer.disconnect();
      shell.style.removeProperty('--ui-site-header-size');
    };
  }, [header, sticky]);
}

/**
 * A drawer has what stands in `part` when there is room for it. When the window becomes wider the part shows again, the
 * button of the drawer is gone, and the drawer would lie on the page without a reason. It closes, and the focus goes to the
 * same thing in the page. Returns `finalFocus` of the drawer.
 */
function useCloseWithRoom(part: HTMLElement | null, close: () => void): () => HTMLElement | true {
  const closeNow = React.useEffectEvent(close);
  const isShown = (): boolean => part !== null && part.getClientRects().length > 0;
  React.useEffect(() => {
    if (!part) return;
    const sizes = new ResizeObserver(() => {
      if (part.getClientRects().length > 0) closeNow();
    });
    sizes.observe(part);
    return () => sizes.disconnect();
  }, [part]);
  return () => (isShown() ? (part?.querySelector<HTMLElement>(tabStops) ?? true) : true);
}

/**
 * The frame of a website: a header, the page and a footer. The document itself scrolls, so a link to a heading, the way
 * back and printing work as people know them. For an app with a sidebar and its own panes use `AppShell`.
 */
export function SiteShell({
  brand,
  nav = noLinks,
  actions,
  aside,
  contents = noHeadings,
  footer,
  note,
  sticky = false,
  children,
  ...props
}: SiteShellProps): React.ReactElement {
  const { strings } = useDesign();
  const mainId = React.useId();
  const current = useCurrentHeading(contents);
  const { name, logo, ...home } = brand;
  const [header, setHeader] = React.useState<HTMLElement | null>(null);
  useHeaderSize(header, sticky);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [asideOpen, setAsideOpen] = React.useState(false);
  const [navigation, setNavigation] = React.useState<HTMLElement | null>(null);
  const [asidePart, setAsidePart] = React.useState<HTMLElement | null>(null);
  const afterMenu = useCloseWithRoom(navigation, () => setMenuOpen(false));
  const afterAside = useCloseWithRoom(asidePart, () => setAsideOpen(false));
  return (
    <div {...props} data-slot="site-shell" data-sticky={sticky ? '' : undefined}>
      <a data-slot="site-shell-skip-link" href={`#${mainId}`}>
        {strings.skipToContent}
      </a>
      <header ref={setHeader} data-slot="site-shell-header">
        <div data-slot="site-shell-bar">
          <SiteAnchor
            {...home}
            own={{
              'data-slot': 'site-shell-brand',
              children: (
                <>
                  {hasContent(logo) ? (
                    <span data-slot="site-shell-logo" aria-hidden="true">
                      {logo}
                    </span>
                  ) : null}
                  {name}
                </>
              ),
            }}
          />
          {nav.length > 0 ? (
            <nav ref={setNavigation} data-slot="site-shell-nav" aria-label={strings.siteNavigation}>
              <ul role="list">
                <SiteLinks links={nav} />
              </ul>
            </nav>
          ) : null}
          {hasContent(actions) ? <div data-slot="site-shell-actions">{actions}</div> : null}
          {nav.length > 0 ? (
            <div data-slot="site-shell-menu">
              <Drawer
                title={strings.siteMenu}
                size="sm"
                open={menuOpen}
                onOpenChange={setMenuOpen}
                finalFocus={afterMenu}
                trigger={<IconButton label={strings.siteMenu} icon={<Icon name="menu" />} tooltip={false} />}
              >
                <nav aria-label={strings.siteNavigation}>
                  <ul role="list" data-slot="site-shell-menu-list">
                    {/* With a router the frame stays, and the menu would stay over the new page. */}
                    <SiteLinks links={nav} onFollow={() => setMenuOpen(false)} />
                  </ul>
                </nav>
              </Drawer>
            </div>
          ) : null}
        </div>
      </header>
      <div data-slot="site-shell-body">
        {aside ? (
          <aside ref={setAsidePart} data-slot="site-shell-aside" aria-label={aside.title}>
            <div data-slot="site-shell-aside-title" aria-hidden="true">
              {aside.title}
            </div>
            {aside.children}
          </aside>
        ) : null}
        {contents.length > 0 ? (
          <nav data-slot="site-shell-contents" aria-label={strings.contents}>
            <div data-slot="site-shell-contents-title" aria-hidden="true">
              {strings.contents}
            </div>
            <ul role="list">
              {contents.map(({ id, label, level = 2 }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    data-slot="site-shell-contents-link"
                    data-level={level}
                    data-selected={id === current ? '' : undefined}
                    aria-current={id === current ? 'location' : undefined}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        {/* The skip link brings the focus here. */}
        <main id={mainId} tabIndex={-1} data-slot="site-shell-main">
          <AsideContext value={setAsideOpen}>{children}</AsideContext>
        </main>
      </div>
      {aside ? (
        <Drawer
          title={aside.title}
          side="start"
          open={asideOpen}
          onOpenChange={setAsideOpen}
          finalFocus={afterAside}
          footer={aside.footer}
        >
          {aside.children}
        </Drawer>
      ) : null}
      {hasContent(footer) || hasContent(note) ? (
        <footer data-slot="site-shell-footer">
          {hasContent(footer) ? (
            <div data-slot="site-shell-footer-content">
              {/* The same as at the top, so nobody needs to hear it again. Only a design with a place for it shows it. */}
              <div data-slot="site-shell-footer-brand" aria-hidden="true">
                {hasContent(logo) ? <span data-slot="site-shell-logo">{logo}</span> : null}
                {name}
              </div>
              {footer}
            </div>
          ) : null}
          {hasContent(note) ? <div data-slot="site-shell-note">{note}</div> : null}
        </footer>
      ) : null}
    </div>
  );
}
