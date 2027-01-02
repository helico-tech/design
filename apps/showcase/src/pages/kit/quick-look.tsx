import { Button, QuickLook, type QuickLookProps, Stack, Text } from '@helico-tech/ui';
import { CollectionGrid, List } from '@helico-tech/ui/list';
import { Container, FileText, Ship } from 'lucide-react';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

interface Paper {
  id: string;
  name: string;
  text: string;
  icon: React.ReactElement;
}
const papers: Paper[] = [
  {
    id: 'plan',
    name: 'Quay plan.pdf',
    icon: <FileText />,
    text: 'The ferry lies at the north side until Monday. Crane 2 loads the train, and crane 3 the trucks.',
  },
  { id: 'ship', name: 'Mette Rask.txt', icon: <Ship />, text: 'Container ship, 210 m. She comes on Tuesday at 06:40.' },
  { id: 'cargo', name: 'Loading list.csv', icon: <Container />, text: '412 containers, of which 31 are cold.' },
  {
    id: 'rules',
    name: 'Rules of the harbour.pdf',
    icon: <FileText />,
    text: Array.from({ length: 40 }, (_, index) => `${index + 1}. Ships keep to the right of buoy ${index + 1}.`).join(
      '\n',
    ),
  },
];

const drawSheet = ({ text }: Paper): React.ReactElement => (
  <Stack gap="sm">
    {text.split('\n').map((line) => (
      <Text key={line}>{line}</Text>
    ))}
  </Stack>
);

const drawActions = (): React.ReactElement => <Button size="sm">Download</Button>;

function Papers<Data>({
  list = 'grid',
  ...props
}: Partial<QuickLookProps<Paper, Data>> & { list?: 'grid' | 'list' }): React.ReactElement {
  const shared = { label: 'Papers', items: papers, getKey: ({ id }: Paper) => id, selectionMode: 'multiple' } as const;
  return (
    <QuickLook<Paper, Data>
      items={papers}
      getKey={({ id }) => id}
      getName={({ name }) => name}
      renderPreview={drawSheet}
      actions={drawActions}
      {...props}
    >
      {list === 'grid' ? (
        <CollectionGrid {...shared} getName={({ name }) => name} renderItem={({ icon }) => ({ media: icon })} />
      ) : (
        <List {...shared} lines="1" renderItem={({ icon, name }) => ({ media: icon, title: name })} />
      )}
    </QuickLook>
  );
}

export default function QuickLookKit(): React.ReactElement {
  return (
    <>
      <Panel title="On top of the list" note="The space bar opens and closes it, and the arrow keys go on.">
        <Specimen width={480}>
          <Papers />
        </Specimen>
      </Panel>
      <Panel title="Beside the list" note="The focus stays in the list.">
        <Specimen width={320}>
          <Papers list="list" mode="peek" />
        </Specimen>
      </Panel>
      <Scene id="quick-look/dialog" height={640} />
      <Scene id="quick-look/long" height={480} width={390} />
      <Scene id="quick-look/peek" height={480} />
      <Scene id="quick-look/loading" height={480} />
      <Scene id="quick-look/failed" height={480} />
    </>
  );
}

const never = (): Promise<string> => new Promise(() => undefined);

export const scenes = {
  dialog: () => <Papers defaultOpen defaultCurrent="ship" />,
  long: () => <Papers defaultOpen defaultCurrent="rules" />,
  peek: () => (
    <Specimen width={320}>
      <Papers list="list" mode="peek" defaultOpen defaultCurrent="plan" />
    </Specimen>
  ),
  loading: () => <Papers defaultOpen defaultCurrent="ship" loadPreview={never} />,
  failed: () => <Papers defaultOpen defaultCurrent="ship" loadPreview={() => Promise.reject(new Error('offline'))} />,
};
