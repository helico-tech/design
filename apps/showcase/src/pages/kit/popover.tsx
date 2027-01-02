import { Button, Checkbox, DescriptionList, Popover, PopoverClose, Stack, Text } from '@helico-tech/ui';
import { Funnel } from 'lucide-react';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

function Filter(): React.ReactElement {
  return (
    <Popover
      trigger={<Button icon={<Funnel />}>Filter</Button>}
      title="Show crossings"
      description="Until you change it again."
      footer={<PopoverClose variant="primary">Done</PopoverClose>}
    >
      <Stack gap="sm">
        <Checkbox label="Late" defaultChecked />
        <Checkbox label="Full" />
        <Checkbox label="Cancelled" />
      </Stack>
    </Popover>
  );
}

export default function PopoverKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Filter />
      </Panel>
      <Panel title="Open">
        <Scene id="popover/facts" height={320} />
        <Scene id="popover/small" height={240} />
        <Scene id="popover/large" height={480} />
        <Scene id="popover/fit" height={240} />
        <Scene id="popover/sides" height={480} />
        <Scene id="popover/long" height={480} width={390} />
      </Panel>
    </>
  );
}

const sides = ['top', 'inline-end', 'bottom', 'inline-start'] as const;

export const scenes = {
  facts: () => (
    <Stack align="center">
      <Popover
        defaultOpen
        trigger={<Button>Meridiaan</Button>}
        title="Meridiaan"
        description="Built in 2014"
        footer={<PopoverClose>Close</PopoverClose>}
      >
        <DescriptionList
          items={[
            { label: 'Cars', value: '118' },
            { label: 'Passengers', value: '900' },
          ]}
        />
      </Popover>
    </Stack>
  ),
  small: () => (
    <Popover defaultOpen size="sm" align="start" trigger={<Button>Wind</Button>} aria-label="Wind">
      <Text>From the west, 7 metres a second.</Text>
    </Popover>
  ),
  large: () => (
    <Popover defaultOpen size="lg" align="start" trigger={<Button>Log</Button>} title="Log of today">
      <Stack>
        {Array.from({ length: 14 }, (_, index) => (
          <Text key={index}>{String(index + 6).padStart(2, '0')}:10. Left Veldhaven on time, 48 cars, calm sea.</Text>
        ))}
      </Stack>
    </Popover>
  ),
  fit: () => (
    <Popover defaultOpen size="fit" align="start" trigger={<Button>Tide</Button>} aria-label="Tide">
      <Text>High at 9:41</Text>
    </Popover>
  ),
  long: () => (
    <Popover
      defaultOpen
      align="start"
      size="lg"
      trigger={<Button icon={<Funnel />}>Filter</Button>}
      title="Überfahrtsgenehmigungen"
      description="Gilt, bis Sie die Auswahl wieder zurücksetzen."
      footer={
        <>
          <PopoverClose>Zurücksetzen</PopoverClose>
          <PopoverClose variant="primary">Überfahrten anzeigen</PopoverClose>
        </>
      }
    >
      <Stack gap="sm">
        <Checkbox label="Mit Verspätungsbenachrichtigung" defaultChecked />
        <Checkbox label="Ausgebucht" />
      </Stack>
    </Popover>
  ),
  sides: () => (
    <Stack align="center" justify="center" gap="2xl">
      {sides.map((side) => (
        <Popover key={side} defaultOpen size="sm" side={side} trigger={<Button>{side}</Button>} aria-label={side}>
          <Text>At the {side}</Text>
        </Popover>
      ))}
    </Stack>
  ),
};
