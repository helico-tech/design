import { MenuItem, Sidebar, SidebarItem, SidebarSection } from '@helico-tech/ui';
import { Anchor, Gauge, LifeBuoy, Ship, Users } from 'lucide-react';
import { ForceLook, lookOf, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOther } from '../../kit/press';
import { Scene } from '../../kit/scene';

export default function SidebarKit(): React.ReactElement {
  return (
    <>
      <Matrix title="States of an item" rows={['item', 'open page']} columns={[...looks, 'disabled']}>
        {(kind, state) => (
          <Specimen width={160}>
            <Sidebar label={`${kind} ${state}`}>
              <SidebarSection>
                <SidebarItem
                  icon={<Ship />}
                  selected={kind === 'open page'}
                  disabled={state === 'disabled'}
                  data-look={lookOf(state)}
                >
                  Ships
                </SidebarItem>
              </SidebarSection>
            </Sidebar>
          </Specimen>
        )}
      </Matrix>
      <Matrix
        title="Status"
        note="Colour is never alone: the badge or the reason says it too."
        rows={['neutral', 'warning', 'danger', 'struck', 'danger, struck']}
        columns={[...looks, 'open page', 'disabled']}
      >
        {(status, state) => {
          const tone = (['warning', 'danger'] as const).find((name) => status.startsWith(name));
          return (
            <Specimen width={200}>
              <Sidebar label={`${status} ${state}`}>
                <SidebarSection>
                  <SidebarItem
                    icon={<Ship />}
                    badge={tone === 'warning' ? '+35' : 6}
                    tone={tone}
                    struck={status.endsWith('struck') ? 'Cancelled' : undefined}
                    selected={state === 'open page'}
                    disabled={state === 'disabled'}
                    data-look={lookOf(state)}
                  >
                    Lisse
                  </SidebarItem>
                </SidebarSection>
              </Sidebar>
            </Specimen>
          );
        }}
      </Matrix>
      <Matrix title="States of a section that can close" rows={looks} columns={['heading']}>
        {(look) => (
          <Specimen width={160}>
            <ForceLook look={look} slot="sidebar-section-label sidebar-section-toggle">
              <Sidebar label={`Section ${look}`}>
                <SidebarSection title="Harbours" collapsible>
                  <SidebarItem icon={<Anchor />}>Veldhaven</SidebarItem>
                </SidebarSection>
              </Sidebar>
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Sections">
        <Specimen width={240}>
          <Sidebar label="Sections">
            <SidebarSection>
              <SidebarItem icon={<Gauge />} selected>
                Departures
              </SidebarItem>
              <SidebarItem icon={<Ship />} badge={6}>
                Ships
              </SidebarItem>
            </SidebarSection>
            <SidebarSection title="Harbours" collapsible>
              <SidebarItem icon={<Anchor />}>Veldhaven</SidebarItem>
              <SidebarItem icon={<Anchor />} badge="Closed">
                Kråkvik, northern terminal with a long name
              </SidebarItem>
            </SidebarSection>
            <SidebarSection title="People" collapsible defaultOpen={false}>
              <SidebarItem icon={<Users />}>Crew</SidebarItem>
            </SidebarSection>
            <SidebarSection title="Help">
              <SidebarItem icon={<LifeBuoy />} disabled>
                Safety drills
              </SidebarItem>
              <SidebarItem>No icon</SidebarItem>
            </SidebarSection>
          </Sidebar>
        </Specimen>
      </Panel>
      <Panel title="A menu of an item" note="Press an item with the other button, or hold it with a finger.">
        <Scene id="sidebar/menu" height={240} width={390} />
      </Panel>
      <Panel title="In an app frame" note="On its own ground, and closed as the design wants it.">
        <Scene id="app-shell/page" height={480} />
        <Scene id="app-shell/sidebar-closed" height={480} />
      </Panel>
    </>
  );
}

export const scenes = {
  menu: () => (
    <PressOther slot="sidebar-item">
      <Sidebar label="Lists">
        <SidebarSection title="Lists">
          <SidebarItem icon={<Ship />} menu={<MenuItem>Rename Ships</MenuItem>}>
            Ships
          </SidebarItem>
          <SidebarItem icon={<Users />} badge={4} menu={<MenuItem>Rename Crew</MenuItem>}>
            Crew
          </SidebarItem>
        </SidebarSection>
      </Sidebar>
    </PressOther>
  ),
};
