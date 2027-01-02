import { TableOfContents, type ContentsItem, Text } from '@helico-tech/ui';
import { ForceLook, Panel } from '../../kit/matrix';

const items: readonly ContentsItem[] = [
  { id: 'crossings', label: 'Crossings', level: 2 },
  { id: 'passengers', label: 'Passengers', level: 3 },
  { id: 'bicycles', label: 'Bicycles', level: 4 },
  { id: 'tickets', label: 'Tickets', level: 5 },
  { id: 'refunds', label: 'Refunds', level: 6 },
];

export default function TableOfContentsKit(): React.ReactElement {
  return (
    <Panel title="On this page">
      <ForceLook look="hover" slot="table-of-contents-link" only={0}>
        <ForceLook look="focus" slot="table-of-contents-link" only={1}>
          <TableOfContents items={items} activeId="passengers" maxLevel={6} />
        </ForceLook>
      </ForceLook>
      {items.map(({ id, label }) => (
        <Text id={id} key={id}>
          {label}
        </Text>
      ))}
    </Panel>
  );
}
