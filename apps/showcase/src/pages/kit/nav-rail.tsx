import { NavRail, type NavRailItem } from '@helico-tech/ui';
import { Calendar, File, Home, Mail, Map, Settings } from 'lucide-react';
import { ForceLook, Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const items: readonly NavRailItem[] = [
  { value: 'home', label: 'Home', icon: <Home /> },
  { value: 'messages', label: 'Messages', count: 4, icon: <Mail /> },
  { value: 'schedule', label: 'Schedule', icon: <Calendar /> },
  { value: 'routes', label: 'Routes', icon: <Map /> },
  { value: 'files', label: 'Files', icon: <File /> },
  { value: 'settings', label: 'Settings', icon: <Settings /> },
];

export default function NavRailKit(): React.ReactElement {
  return (
    <Panel title="Find a workspace">
      <ForceLook look="hover" slot="nav-rail-item" only={0}>
        <NavRail items={items} label="Workspace" defaultValue="messages" />
      </ForceLook>
      <ForceLook look="focus" slot="nav-rail-item" only={1}>
        <NavRail items={items} label="Workspace" side="end" />
      </ForceLook>
      <ForceLook look="active" slot="nav-rail-item" only={2}>
        <NavRail items={items} label="Workspace" side="bottom" />
      </ForceLook>
      <Scene id="nav-rail/phone" height={320} width={390} />
    </Panel>
  );
}

export const scenes = {
  phone: () => <NavRail items={items} label="Workspace" defaultValue="settings" />,
};
