import { type CommandEntry, CommandPalette, Kbd, Text } from '@helico-tech/ui';
import {
  Activity,
  Anchor,
  ChartSpline,
  Contact,
  FolderOpen,
  LogOut,
  Mail,
  Newspaper,
  Search,
  Settings,
  Ship,
  SquareCheckBig,
} from 'lucide-react';
import type * as React from 'react';
import { useKept } from '../../data/kept';
import { goToApp } from './account';

const places = [
  { id: 'departures', label: 'Departures', icon: <Ship />, keywords: ['timetable', 'crossings', 'today'] },
  { id: 'fleet', label: 'Fleet', icon: <Anchor />, keywords: ['ships', 'vessels'] },
  {
    id: 'back-office',
    label: 'Customers',
    icon: <Contact />,
    keywords: ['back office', 'payments', 'refund', 'companies'],
  },
  { id: 'mail', label: 'Mail', icon: <Mail />, keywords: ['messages', 'inbox', 'post'] },
  { id: 'files', label: 'Files', icon: <FolderOpen />, keywords: ['inspection photos', 'ship drawings', 'upload'] },
  { id: 'todo', label: 'To-do', icon: <SquareCheckBig />, keywords: ['tasks', 'lists'] },
  { id: 'analytics', label: 'Sales and delays', icon: <ChartSpline />, keywords: ['analytics', 'numbers', 'charts'] },
  { id: 'observability', label: 'Services', icon: <Activity />, keywords: ['observability', 'metrics', 'logs'] },
  { id: 'settings', label: 'Settings', icon: <Settings />, keywords: ['preferences', 'options'] },
  { id: 'blog', label: 'Stories', icon: <Newspaper />, keywords: ['blog', 'news', 'website'] },
  { id: 'browse', label: 'Archive', icon: <Search />, keywords: ['search', 'browse', 'old crossings'] },
] as const;

const none: readonly CommandEntry[] = [];

interface PaletteProps {
  /** The page that is open. People are there already. */
  app: string;
  /** What this page can do, in groups. */
  commands?: readonly CommandEntry[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** Everything that the open page can do, and the way to all others. Mod+K opens it. */
export function Palette({ app, commands = none, ...props }: PaletteProps): React.ReactElement {
  const [recent, setRecent] = useKept<readonly string[]>(`commands:${app}`, []);
  return (
    <CommandPalette
      {...props}
      commands={[
        ...commands,
        {
          label: 'Go to',
          options: places
            .filter(({ id }) => id !== app)
            .map(({ id, label, icon, keywords }) => ({
              id: `go-${id}`,
              label,
              icon,
              keywords,
              onSelect: () => goToApp(id),
            })),
        },
        {
          label: 'Account',
          options: [
            {
              id: 'sign-out',
              label: 'Sign out',
              icon: <LogOut />,
              onSelect: () => goToApp('sign-in', { return: app }),
            },
          ],
        },
      ]}
      recent={recent}
      onRun={({ id }) => setRecent((before) => [id, ...before.filter((one) => one !== id)].slice(0, 3))}
      footer={
        <Text variant="caption" tone="secondary">
          <Kbd size="sm" keys="Enter" /> to run, <Kbd size="sm" keys="Escape" /> to close
        </Text>
      }
    />
  );
}
