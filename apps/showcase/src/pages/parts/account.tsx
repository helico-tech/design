import { Button, Menu, MenuItem, MenuSeparator } from '@helico-tech/ui';
import { LogOut, Settings, Ship, SquareCheckBig } from 'lucide-react';
import type * as React from 'react';
import { addressOf, navigate } from '../../settings';

/** The state of a page in the address means nothing on another one. */
const ownState = { crossing: null, list: null, panel: null, q: null, show: null, sort: null, task: null, view: null };

/** Another app of the company, with the same look. */
export function goToApp(id: string, change: Readonly<Record<string, string | null>> = {}): void {
  navigate(addressOf(`/${id}`, { ...ownState, return: null, step: null, ...change }));
}

/** The person who is signed in, the other apps, and the way out. Signing in again leads back to `app`. */
export function AccountMenu({ app }: { app: string }): React.ReactElement {
  return (
    <Menu align="end" trigger={<Button variant="ghost">Ines Achterberg</Button>}>
      <MenuItem icon={<Ship />} disabled={app === 'departures'} onClick={() => goToApp('departures')}>
        Departures
      </MenuItem>
      <MenuItem icon={<SquareCheckBig />} disabled={app === 'todo'} onClick={() => goToApp('todo')}>
        To-do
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
