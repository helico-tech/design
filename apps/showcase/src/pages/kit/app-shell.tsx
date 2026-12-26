import {
  AppShell,
  type AppShellProps,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Stack,
  Text,
  TextField,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
} from '@helico-tech/ui';
import { Anchor, ArrowDownUp, Funnel, Gauge, Printer, Ship, Waves } from 'lucide-react';
import { ForceLook, Panel } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';
import { useShowcase } from '../../settings';

const stay: React.MouseEventHandler = (event) => event.preventDefault();
const doNothing = (): void => undefined;

function Frame(props: Partial<AppShellProps>): React.ReactElement {
  const { settings } = useShowcase();
  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title="Ships"
      subtitle="6 ships, 1 in dry dock"
      breadcrumbs={[{ label: 'Fleet', href: '#fleet', onClick: stay }, { label: 'Ships' }]}
      sidebar={
        <Sidebar label="Main">
          <SidebarSection>
            <SidebarItem icon={<Gauge />}>Departures</SidebarItem>
            <SidebarItem icon={<Ship />} selected badge={6}>
              Ships
            </SidebarItem>
          </SidebarSection>
          <SidebarSection title="Harbours" collapsible>
            <SidebarItem icon={<Anchor />}>Veldhaven</SidebarItem>
            <SidebarItem icon={<Anchor />}>Sundholm</SidebarItem>
          </SidebarSection>
        </Sidebar>
      }
      search={<TextField type="search" aria-label="Search ships" placeholder="Search" />}
      actions={
        <>
          <ToolbarButton icon={<Printer />}>Print</ToolbarButton>
          <ToolbarButton icon={<Ship />} primary>
            Add ship
          </ToolbarButton>
        </>
      }
      account={<Text truncate>Ines Achterberg</Text>}
      history={{ onBack: doNothing }}
      inspector={<Text>Built in 2014, 118 cars, 900 passengers.</Text>}
      inspectorTitle="Meridiaan"
      windowState={settings.window}
      {...props}
    >
      {props.children ?? (
        <Stack>
          <Text>Meridiaan, Noorderlicht, Tij, Zilvermeeuw, Bakboord, Stella Maris.</Text>
        </Stack>
      )}
    </AppShell>
  );
}

export default function AppShellKit(): React.ReactElement {
  return (
    <Panel title="Frames" note="Each one is a window of its own. Drag the edges of the panes, and try the keyboard.">
      <Scene id="app-shell/page" height={480} />
      <Scene id="app-shell/inspector" height={480} />
      <Scene id="app-shell/sidebar-closed" height={480} />
      <Scene id="app-shell/views" height={480} />
      <Scene id="app-shell/flush" height={480} />
      <Scene id="app-shell/minimal" height={320} />
      <Scene id="app-shell/skip-link" height={320} />
      <Scene id="app-shell/edge-hover" height={240} />
      <Scene id="app-shell/edge-active" height={240} />
      <Scene id="app-shell/page" height={640} width={390} />
      <Scene id="app-shell/views" height={640} width={390} />
      <Scene id="app-shell/drawer" height={640} width={860} />
    </Panel>
  );
}

const ships = Array.from({ length: 40 }, (_, index) => `Berth ${index + 1}`);

export const scenes = {
  page: () => <Frame />,
  inspector: () => <Frame defaultInspectorOpen />,
  'sidebar-closed': () => <Frame defaultSidebarOpen={false} />,
  /** Every part of the frame at once, with long names. */
  views: () => (
    <Frame
      product={{ name: 'Veldhaven and Lisse aan Zee United Ferries', icon: <Waves /> }}
      breadcrumbs={[
        { label: 'Veldhaven Ferries', href: '#home', onClick: stay },
        { label: 'Fleet and maintenance', href: '#fleet', onClick: stay },
        { label: 'Ships' },
      ]}
      views={
        <Toolbar label="Views">
          <ToolbarGroup label="Show">
            <ToolbarButton pressed>In service</ToolbarButton>
            <ToolbarButton pressed={false}>Dry dock</ToolbarButton>
          </ToolbarGroup>
        </Toolbar>
      }
      viewActions={
        <>
          <ToolbarButton icon={<Funnel />}>Filter</ToolbarButton>
          <ToolbarButton icon={<ArrowDownUp />}>Order</ToolbarButton>
        </>
      }
    />
  ),
  flush: () => (
    <Frame content="flush">
      <Text>The content has the whole area, up to the edges.</Text>
    </Frame>
  ),
  minimal: () => (
    <AppShell product={{ name: 'Veldhaven Ferries' }} title="Only what is required">
      <Stack>
        {ships.map((berth) => (
          <Text key={berth}>{berth}</Text>
        ))}
      </Stack>
    </AppShell>
  ),
  'skip-link': () => (
    <ForceLook look="focus" slot="app-shell-skip-link">
      <Frame />
    </ForceLook>
  ),
  'edge-hover': () => (
    <ForceLook look="hover" slot="app-shell-resizer">
      <Frame defaultInspectorOpen />
    </ForceLook>
  ),
  'edge-active': () => (
    <ForceLook look="active" slot="app-shell-resizer">
      <Frame defaultInspectorOpen />
    </ForceLook>
  ),
  /** Below 1000 px the inspector is a layer that starts closed. */
  drawer: () => (
    <PressOnce name="Show details">
      <Frame />
    </PressOnce>
  ),
};
