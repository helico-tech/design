import { Button, Stack, Text } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

export default function StackKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Gap" rows={['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl']} columns={['row', 'column']}>
        {(gap, direction) => (
          <Stack gap={gap} direction={direction} align="start">
            <Text>One</Text>
            <Text>Two</Text>
          </Stack>
        )}
      </Matrix>
      <Matrix title="Align" rows={['row', 'column']} columns={['stretch', 'start', 'center', 'end', 'baseline']}>
        {(direction, align) => (
          <Specimen width={160}>
            <Stack direction={direction} align={align}>
              <Button size="lg">One</Button>
              <Button size="xs">Two</Button>
            </Stack>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Justify" rows={['start', 'center', 'end', 'between']} columns={['row']}>
        {(justify) => (
          <Specimen width={320}>
            <Stack direction="row" justify={justify}>
              <Button size="sm">One</Button>
              <Button size="sm">Two</Button>
            </Stack>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Wrap">
        <Specimen width={240}>
          <Stack direction="row" wrap gap="sm">
            {['Veldhaven', 'Sundholm', 'Oosterbaai', 'Kråkvik', 'Lisse aan Zee'].map((port) => (
              <Button key={port} size="sm">
                {port}
              </Button>
            ))}
          </Stack>
        </Specimen>
      </Panel>
    </>
  );
}
