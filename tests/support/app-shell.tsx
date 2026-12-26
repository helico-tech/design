import {
  AppShell,
  type AppShellProps,
  defineDesign,
  type DesignDefinition,
  type DesignOptions,
  Sidebar,
  SidebarItem,
  SidebarSection,
  TextField,
  Toolbar,
  ToolbarButton,
} from '@helico-tech/ui';
import { renderIn, slots } from './render';

export const icon = <svg viewBox="0 0 24 24" />;
export const everything: AppShellProps = {
  product: { name: 'Veldhaven Ferries', icon },
  title: 'Departures',
  subtitle: '6 today',
  breadcrumbs: [{ label: 'Harbour', href: '#harbour' }, { label: 'Departures' }],
  sidebar: (
    <Sidebar label="Main">
      <SidebarSection>
        <SidebarItem href="#departures" icon={icon} selected>
          Departures
        </SidebarItem>
        <SidebarItem href="#ships" icon={icon}>
          Ships
        </SidebarItem>
      </SidebarSection>
    </Sidebar>
  ),
  actions: <ToolbarButton icon={icon}>Add crossing</ToolbarButton>,
  views: (
    <Toolbar label="Views">
      <ToolbarButton pressed>Plan</ToolbarButton>
      <ToolbarButton pressed={false}>Log</ToolbarButton>
    </Toolbar>
  ),
  viewActions: <ToolbarButton icon={icon}>Filter</ToolbarButton>,
  search: <TextField type="search" aria-label="Search" />,
  account: <span>Ines</span>,
  history: { onBack: () => {} },
  inspector: <p>Tij, 140 cars</p>,
  inspectorTitle: 'Crossing',
  children: <p>Timetable</p>,
};

export const renderShell = (design: DesignDefinition, props: Partial<AppShellProps> = {}) =>
  renderIn(design, <AppShell {...everything} {...props} />, { root: true });

/** The same design with another frame. */
export const withShell = (design: DesignDefinition, appShell: Partial<DesignOptions['appShell']>): DesignDefinition =>
  defineDesign({ ...design, options: { ...design.options, appShell: { ...design.options.appShell, ...appShell } } });

/** Parts and controls of one row that lie on each other, and controls in the bars that are not on the screen. */
export function misplaced(): string[] {
  const problems: string[] = [];
  for (const row of slots('app-shell-row')) {
    // Controls too: a part can have room of its own while what is in it sticks out.
    for (const selector of ['[data-slot="app-shell-part"]', ':is(a, button)']) {
      const things = [...row.querySelectorAll<HTMLElement>(selector)]
        .map((thing) => ({
          name: thing.dataset['part'] ?? thing.getAttribute('aria-label') ?? thing.textContent,
          box: thing.getBoundingClientRect(),
        }))
        .filter(({ box }) => box.width > 0);
      for (const [index, { name, box }] of things.entries()) {
        for (const other of things.slice(index + 1)) {
          const shared = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
          if (shared > 0.5) problems.push(`${name} lies on ${other.name}`);
        }
      }
    }
  }
  for (const control of document.querySelectorAll('[data-slot="app-shell-bar"] :is(button, a, input)')) {
    const { left, right, width } = control.getBoundingClientRect();
    if (width > 0 && (left < -0.5 || right > innerWidth + 0.5))
      problems.push(`${control.getAttribute('aria-label') ?? control.textContent} is outside the screen`);
  }
  return problems;
}
