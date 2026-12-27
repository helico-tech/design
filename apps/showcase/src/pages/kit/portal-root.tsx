import { Button, DesignProvider, Select, Stack, Tooltip } from '@helico-tech/ui';
import { useAllStyles } from '../../designs';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';
import { useShowcase } from '../../settings';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

export default function PortalRootKit(): React.ReactElement {
  return (
    <Panel title="Popups of nested scopes" note="Each popup has the design and scheme of the button that opened it.">
      {/* 120 for each design. */}
      <Scene id="portal-root/nested" height={720} />
      <Scene id="portal-root/dark-select" height={240} />
    </Panel>
  );
}

function Nested(): React.ReactElement {
  useAllStyles();
  const { designs } = useShowcase();
  return (
    <Stack gap="xl" align="start">
      {designs.map(({ id, definition }) => (
        <DesignProvider key={id} design={definition}>
          <Stack gap="lg" align="start">
            <Tooltip content={`Tooltip of ${definition.name}`} side="inline-end" open>
              <Button>{definition.name}</Button>
            </Tooltip>
            <DesignProvider scheme="dark">
              <Specimen>
                <Tooltip content="Tooltip of the dark box" side="inline-end" open>
                  <Button>Dark box</Button>
                </Tooltip>
              </Specimen>
            </DesignProvider>
          </Stack>
        </DesignProvider>
      ))}
    </Stack>
  );
}

export const scenes = {
  nested: Nested,
  'dark-select': () => (
    <DesignProvider scheme="dark">
      <Specimen width={240}>
        <Select aria-label="Port" items={ports} defaultValue="sundholm" defaultOpen />
      </Specimen>
    </DesignProvider>
  ),
};
