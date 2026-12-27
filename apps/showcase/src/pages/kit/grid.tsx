import { Card, Grid, Text } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const ships = ['Meridiaan', 'Noordster', 'Zilvermeeuw', 'Stormvogel', 'Albatros', 'Kompas'];
const cards = (count: number): React.ReactNode =>
  ships.slice(0, count).map((ship, index) => (
    <Card key={ship}>
      <Text>{index === 1 ? `${ship}, the only one with a crane on deck` : ship}</Text>
    </Card>
  ));

export default function GridKit(): React.ReactElement {
  return (
    <>
      {([1, 2, 3, 4, 5, 6] as const).map((columns) => (
        <Panel key={columns} title={`At most ${columns}`}>
          <Grid columns={columns} minWidth="xs">
            {cards(6)}
          </Grid>
        </Panel>
      ))}
      <Matrix title="Narrowest column" rows={['xs', 'sm', 'md', 'lg']} columns={['720 pixels']}>
        {(minWidth) => (
          <Specimen width={720}>
            <Grid columns={6} minWidth={minWidth}>
              {cards(6)}
            </Grid>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Space" rows={['none', 'xs', 'sm', 'md', 'lg', 'xl']} columns={['480 pixels']}>
        {(gap) => (
          <Specimen width={480}>
            <Grid gap={gap} minWidth="xs">
              {cards(3)}
            </Grid>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Align" rows={['stretch', 'start', 'center']} columns={['480 pixels']}>
        {(align) => (
          <Specimen width={480}>
            <Grid align={align} minWidth="xs">
              {cards(3)}
            </Grid>
          </Specimen>
        )}
      </Matrix>
    </>
  );
}
