import { DesignProvider, Select, Stack, Text } from '@helico-tech/ui';
import type * as React from 'react';
import { addressOf, followLink, navigate, type Settings, useAddress, useShowcase } from '../settings';

const choices = {
  scheme: { label: 'Scheme', fallback: 'system', options: { system: 'System', light: 'Light', dark: 'Dark' } },
  density: {
    label: 'Density',
    fallback: 'default',
    options: { default: 'Default density', compact: 'Compact', regular: 'Regular', relaxed: 'Relaxed' },
  },
  dir: { label: 'Direction', fallback: 'ltr', options: { ltr: 'Left to right', rtl: 'Right to left' } },
} as const;

/** Links to all pages and the switches for the look. Not part of any design: it wears the one that is open. */
export function Bar({ problems }: { /** Of the styles that show. */ problems: readonly string[] }): React.ReactElement {
  const { settings, designs } = useShowcase();
  const unfinished = [
    ...designs.flatMap((design) => design.problems.map((problem) => `${design.id} ${problem}`)),
    ...problems.map((problem) => `${settings.design} ${problem}`),
  ];
  const { path } = useAddress();
  const set = (name: keyof Settings, value: string | null): void =>
    navigate(addressOf(path, { [name]: value }), { replace: true });
  const links = { '/': 'Pages', '/kit': 'Kit', '/compare': 'Compare' };
  return (
    <DesignProvider direction="ltr" density="regular" className="bar">
      <nav aria-label="Showcase">
        {Object.entries(links).map(([to, name]) => (
          <a
            key={to}
            href={addressOf(to, { page: null })}
            onClick={followLink}
            aria-current={(to === '/' ? path === to : path.startsWith(to)) ? 'page' : undefined}
          >
            {name}
          </a>
        ))}
      </nav>
      <Stack direction="row" gap="sm" align="center" wrap>
        <Select
          aria-label="Design"
          size="sm"
          items={designs.map(({ id, definition }) => ({ value: id, label: definition.name }))}
          value={settings.design}
          onValueChange={(value) => set('design', value)}
        />
        {(Object.keys(choices) as (keyof typeof choices)[]).map((name) => {
          const { label, fallback, options } = choices[name];
          return (
            <Select
              key={name}
              aria-label={label}
              size="sm"
              items={Object.entries(options).map(([value, text]) => ({ value, label: text }))}
              value={settings[name] ?? fallback}
              onValueChange={(value) => set(name, value === fallback ? null : value)}
            />
          );
        })}
      </Stack>
      {unfinished.length > 0 ? (
        <Text variant="caption" tone="warning">
          Not finished: {unfinished.join(', ')}
        </Text>
      ) : null}
    </DesignProvider>
  );
}
