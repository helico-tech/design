import { Avatar, AvatarGroup, categoryNames } from '@helico-tech/ui';
import { crew } from '../../data/ferries';
import { Matrix, Panel } from '../../kit/matrix';

// A file, because the content policy of the showcase has no pictures in an address.
const picture = `${import.meta.env.BASE_URL}portrait.svg`;
const teams = ['Deck', 'Engine room', 'Harbour', 'Kitchen', 'Night watch', 'Office', 'Safety', 'Tickets'];
const people = crew.map((name) => ({ name, color: 'auto' as const }));

export default function AvatarKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Size and shape" rows={['xs', 'sm', 'md', 'lg', 'xl']} columns={['circle', 'square', 'picture']}>
        {(size, shape) => (
          <Avatar
            name="Ines Achterberg"
            size={size}
            shape={shape === 'square' ? 'square' : 'circle'}
            src={shape === 'picture' ? picture : undefined}
          />
        )}
      </Matrix>
      <Panel title="Colours" note="With `auto` a name always gets the same one.">
        {categoryNames.map((color, place) => (
          <Avatar key={color} name={teams[place] ?? color} color={color} shape="square" />
        ))}
        {crew.map((name) => (
          <Avatar key={name} name={name} color="auto" />
        ))}
      </Panel>
      <Panel title="A group">
        <AvatarGroup label="Crew" people={people} />
        <AvatarGroup label="Two of the crew" people={people.slice(0, 2)} size="sm" />
        <AvatarGroup label="Ships" people={people} shape="square" size="lg" max={3} />
      </Panel>
    </>
  );
}
