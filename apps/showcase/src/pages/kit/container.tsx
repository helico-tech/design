import { Card, Container, Text } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const widths = ['form', 'prose', 'page', 'wide', 'full'] as const;

export default function ContainerKit(): React.ReactElement {
  return (
    <>
      {widths.map((width) => (
        <Panel key={width} title={`Width: ${width}`}>
          <Container width={width}>
            <Card>
              <Text>
                The wind turned to the west at five in the morning, and the captain had twenty minutes to choose. A ship
                that waits at the quay in such a sea does not wait, it works.
              </Text>
            </Card>
          </Container>
        </Panel>
      ))}
      <Matrix title="Padding" rows={['none', 'md', 'lg']} columns={['narrow']}>
        {(padding) => (
          <Specimen width={320}>
            <Container padding={padding}>
              <Card>
                <Text>Room at the sides</Text>
              </Card>
            </Container>
          </Specimen>
        )}
      </Matrix>
    </>
  );
}
