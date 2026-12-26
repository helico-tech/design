import { categoryNames, Tag, TagGroup } from '@helico-tech/ui';
import { Anchor } from 'lucide-react';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;
const start = ['Veldhaven', 'Sundholm', 'Oosterbaai', 'Kråkvik', 'Lisse aan Zee'];

export default function TagKit(): React.ReactElement {
  const [ports, setPorts] = React.useState(start);
  return (
    <>
      <Matrix
        title="States"
        rows={['plain', 'button', 'selected', 'with a cross']}
        columns={[...looks, 'disabled']}
        note="Plain words do not answer to the pointer."
      >
        {(kind, state) => (
          <ForceLook look={state} slot={kind === 'with a cross' ? 'tag-remove' : 'tag-button'}>
            <Tag
              onClick={kind === 'button' || kind === 'selected' ? nothing : undefined}
              onRemove={kind === 'with a cross' ? nothing : undefined}
              selected={kind === 'selected'}
              disabled={state === 'disabled'}
            >
              Sundholm
            </Tag>
          </ForceLook>
        )}
      </Matrix>
      <Matrix title="Colours and sizes" rows={categoryNames} columns={['md', 'sm']}>
        {(color, size) => (
          <Tag color={color} size={size} icon={color === 'gray' ? <Anchor /> : undefined}>
            {color}
          </Tag>
        )}
      </Matrix>
      <Panel title="A group" note="Remove one with the cross, Delete or Backspace. The focus goes to the next one.">
        <Specimen width={320}>
          <TagGroup label="Ports">
            {ports.map((port) => (
              <Tag key={port} onRemove={() => setPorts((all) => all.filter((other) => other !== port))}>
                {port}
              </Tag>
            ))}
            <Tag onRemove={nothing}>Fahrplanabweichungsbenachrichtigungseinstellungen</Tag>
          </TagGroup>
        </Specimen>
      </Panel>
    </>
  );
}
