import { Button, Menu, MenuItem, MenuSeparator } from '@helico-tech/ui';
import { Anchor, LogOut, Settings, Ship, SquareCheckBig } from 'lucide-react';
import type * as React from 'react';
import { addressOf, navigate } from '../../settings';

/** What pages keep in the address. It means nothing on another one. */
const pageState = 'crossing due home list panel q return ship show sort state status step task view'.split(' ');
const cleared = Object.fromEntries(pageState.map((name) => [name, null]));

/** The address of another app of the company, with the same look. */
export const addressOfApp = (id: string, change: Readonly<Record<string, string | null>> = {}): string =>
  addressOf(`/${id}`, { ...cleared, ...change });

export function goToApp(id: string, change?: Readonly<Record<string, string | null>>): void {
  navigate(addressOfApp(id, change));
}

/** The person who is signed in, the other apps, and the way out. Signing in again leads back to `app`. */
export function AccountMenu({ app }: { app: string }): React.ReactElement {
  return (
    <Menu align="end" trigger={<Button variant="ghost">Ines Achterberg</Button>}>
      <MenuItem icon={<Ship />} disabled={app === 'departures'} onClick={() => goToApp('departures')}>
        Departures
      </MenuItem>
      <MenuItem icon={<Anchor />} disabled={app === 'fleet'} onClick={() => goToApp('fleet')}>
        Fleet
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
