import { categoryNames, Tag, TagGroup } from '@helico-tech/ui';
import { Anchor } from 'lucide-react';
import * as React from 'react';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;
const groups = {
  blue: 'Passengers',
  orange: 'Freight',
  teal: 'Coast',
  yellow: 'Night',
  purple: 'Islands',
  pink: 'Summer only',
  green: 'Electric',
  gray: 'In port',
} as const;
const start = ['Veldhaven', 'Sundholm', 'Oosterbaai', 'Kråkvik', 'Lisse aan Zee'];

export default function TagKit(): React.ReactElement {
  const [ports, setPorts] = React.useState(start);
  const [kinds, setKinds] = React.useState<readonly string[]>(['purple']);
  const toggle = (kind: string): void =>
    setKinds((on) => (on.includes(kind) ? on.filter((other) => other !== kind) : [...on, kind]));
  return (
    <>
      <Matrix
        title="States"
        rows={['plain', 'button', 'selected', 'with a cross', 'button and cross']}
        columns={[...looks, 'disabled']}
        note="Plain words do not answer to the pointer."
      >
        {(kind, state) => (
          <ForceLook look={state} slot={kind.endsWith('cross') ? 'tag-remove' : 'tag-button'}>
            <Tag
              onClick={kind.startsWith('button') || kind === 'selected' ? nothing : undefined}
              onRemove={kind.endsWith('cross') ? nothing : undefined}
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
            {groups[color]}
          </Tag>
        )}
      </Matrix>
      <Panel title="A filter" note="Press one. What is on must also show without its colour.">
        <TagGroup label="Kind of crossing">
          {(['teal', 'purple', 'yellow'] as const).map((color) => (
            <Tag key={color} color={color} selected={kinds.includes(color)} onClick={() => toggle(color)}>
              {groups[color]}
            </Tag>
          ))}
        </TagGroup>
      </Panel>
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
