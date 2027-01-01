import { Badge, OverflowList, type OverflowListProps } from '@helico-tech/ui';
import { Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const tags = ['Veldhaven', 'Sundholm', 'Zeewijk', 'Skarholm', 'Tarnby', 'Springhaven', 'Oosterbaai'];

function Tags({ from, defaultOpen }: Pick<OverflowListProps<string>, 'from' | 'defaultOpen'>): React.ReactElement {
  return (
    <OverflowList
      items={tags}
      getKey={(tag) => tag}
      getName={(tag) => tag}
      from={from}
      defaultOpen={defaultOpen}
      renderItem={(tag) => <Badge>{tag}</Badge>}
    />
  );
}

export default function OverflowListKit(): React.ReactElement {
  return (
    <Panel title="Ports that fit">
      <Specimen width={200}>
        <Tags />
      </Specimen>
      <Scene id="overflow-list/start" width={390} height={320} />
    </Panel>
  );
}

export const scenes = {
  start: () => (
    <Specimen width={160}>
      <Tags from="start" defaultOpen />
    </Specimen>
  ),
};
