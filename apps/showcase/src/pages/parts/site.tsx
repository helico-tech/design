import { type CommandEntry, CopyButton, IconButton, Link, SiteShell, type SiteShellProps } from '@helico-tech/ui';
import { Search, Waves } from 'lucide-react';
import * as React from 'react';
import { stories } from '../../data/stories';
import { addressOf, followLink, navigate } from '../../settings';
import { addressOfApp } from './account';
import { Palette } from './palette';

/** A link to another page of the site, as the `Link` of a router. */
export function Go({ href, onClick, children, ...props }: React.ComponentProps<'a'>): React.ReactElement {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        followLink(event);
      }}
    >
      {children}
    </a>
  );
}

export const addressOfStory = (id: string): string => addressOfApp('article', { story: id });

const parts = [
  { id: 'blog', label: 'Stories' },
  { id: 'browse', label: 'Archive' },
  { id: 'departures', label: 'Today' },
] as const;

const none: readonly CommandEntry[] = [];

interface SiteProps extends Pick<SiteShellProps, 'aside' | 'children' | 'contents'> {
  /** The part of the site that is open. */
  part: 'blog' | 'browse';
  /** What this page can do, for the palette. */
  commands?: readonly CommandEntry[];
}

/** The frame of the website of the ferry company: the same header and footer on every page. */
export function Site({ part, commands = none, ...props }: SiteProps): React.ReactElement {
  const [searching, setSearching] = React.useState(false);
  return (
    <SiteShell
      sticky
      brand={{ name: 'Veldhaven Ferries', logo: <Waves />, href: addressOfApp('blog'), render: <Go /> }}
      nav={parts.map(({ id, label }) => ({
        label,
        href: addressOfApp(id),
        current: id === part,
        render: <Go />,
      }))}
      actions={
        <>
          <IconButton label="Search" shortcut="Mod+K" icon={<Search />} onClick={() => setSearching(true)} />
          <Palette
            app={part}
            open={searching}
            onOpenChange={setSearching}
            commands={[
              ...commands,
              {
                label: 'Stories',
                options: stories.map(({ id, title, topic }) => ({
                  id: `story-${id}`,
                  label: title,
                  keywords: [topic],
                  onSelect: () => navigate(addressOfStory(id), { arrive: true }),
                })),
              },
            ]}
          />
        </>
      }
      footer={
        <>
          {parts.map(({ id, label }) => (
            <Link key={id} appearance="quiet" href={addressOfApp(id)} onClick={followLink}>
              {label}
            </Link>
          ))}
          <Link appearance="quiet" href={addressOfApp('sign-in', { return: 'departures' })} onClick={followLink}>
            For our people
          </Link>
          <CopyButton
            size="sm"
            showLabel
            label="Copy the address"
            value={() => location.origin + addressOf(location.pathname)}
          />
        </>
      }
      note="Veldhaven Ferries does not exist. Its ships, people and stories are invented."
      {...props}
    />
  );
}
