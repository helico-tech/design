import { Button, Menu, MenuItem, MenuSeparator } from '@helico-tech/ui';
import {
  Activity,
  Anchor,
  ChartSpline,
  Command,
  Contact,
  FolderOpen,
  LogOut,
  Mail,
  Settings,
  Ship,
  SquareCheckBig,
} from 'lucide-react';
import type * as React from 'react';
import { addressOf, navigate } from '../../settings';

/** What pages keep in the address. It means nothing on another one. */
const pageState = (
  'age box captain columns crossing customer doc due event filter folder from group home list live message night open ' +
  'outcome page pane panel q range return season service ship show sort span state status step story tab task to ' +
  'topic type view weather year'
).split(' ');
const cleared = Object.fromEntries(pageState.map((name) => [name, null]));

/** The address of another app of the company, with the same look. */
export const addressOfApp = (id: string, change: Readonly<Record<string, string | null>> = {}): string =>
  addressOf(`/${id}`, { ...cleared, ...change });

export function goToApp(id: string, change?: Readonly<Record<string, string | null>>): void {
  navigate(addressOfApp(id, change));
}

interface AccountMenuProps {
  app: string;
  /** Opens the palette of the app, for people without a keyboard and those who do not know its keys. */
  onCommands?: () => void;
}

/** The person who is signed in, the other apps, and the way out. Signing in again leads back to `app`. */
export function AccountMenu({ app, onCommands }: AccountMenuProps): React.ReactElement {
  return (
    <Menu align="end" trigger={<Button variant="ghost">Ines Achterberg</Button>}>
      {onCommands ? (
        <>
          <MenuItem icon={<Command />} shortcut="Mod+K" onClick={onCommands}>
            Commands
          </MenuItem>
          <MenuSeparator />
        </>
      ) : null}
      <MenuItem icon={<Ship />} disabled={app === 'departures'} onClick={() => goToApp('departures')}>
        Departures
      </MenuItem>
      <MenuItem icon={<Anchor />} disabled={app === 'fleet'} onClick={() => goToApp('fleet')}>
        Fleet
      </MenuItem>
      <MenuItem icon={<Contact />} disabled={app === 'back-office'} onClick={() => goToApp('back-office')}>
        Customers
      </MenuItem>
      <MenuItem icon={<Mail />} disabled={app === 'mail'} onClick={() => goToApp('mail')}>
        Mail
      </MenuItem>
      <MenuItem icon={<FolderOpen />} disabled={app === 'files'} onClick={() => goToApp('files')}>
        Files
      </MenuItem>
      <MenuItem icon={<SquareCheckBig />} disabled={app === 'todo'} onClick={() => goToApp('todo')}>
        To-do
      </MenuItem>
      <MenuItem icon={<ChartSpline />} disabled={app === 'analytics'} onClick={() => goToApp('analytics')}>
        Sales and delays
      </MenuItem>
      <MenuItem icon={<Activity />} disabled={app === 'observability'} onClick={() => goToApp('observability')}>
        Services
      </MenuItem>
      <MenuItem icon={<Settings />} disabled={app === 'settings'} onClick={() => goToApp('settings')}>
        Settings
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<LogOut />} onClick={() => goToApp('sign-in', { return: app })}>
        Sign out
      </MenuItem>
    </Menu>
  );
}
