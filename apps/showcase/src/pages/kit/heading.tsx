import { Heading } from '@helico-tech/ui';
import { ForceLook, looks, Panel, Specimen } from '../../kit/matrix';

export default function HeadingKit(): React.ReactElement {
  return (
    <>
      <Panel title="Sizes">
        {(['sm', 'md', 'lg', 'xl', 'display'] as const).map((size) => (
          <Specimen key={size} width={720}>
            <Heading level={4} size={size}>
              Winter on the water
            </Heading>
          </Specimen>
        ))}
      </Panel>
      <Panel title="A link to itself">
        {looks.map((look) => (
          <ForceLook key={look} look={look} slot="heading heading-anchor">
            <Heading level={4} id={`storm-${look}`} anchor>
              Storm warning
            </Heading>
          </ForceLook>
        ))}
      </Panel>
      <Panel title="Long words">
        <Specimen width={240}>
          <Heading level={4} size="lg">
            Fahrplanabweichungsbenachrichtigungseinstellungen
          </Heading>
        </Specimen>
      </Panel>
    </>
  );
}
