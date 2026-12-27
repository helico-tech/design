import { Badge, Button, Card, DescriptionList, Grid, Image, Text } from '@helico-tech/ui';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const nothing = (): void => undefined;

export default function CardKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Variant and padding" rows={['plain', 'raised', 'sunken']} columns={['md', 'sm', 'none']}>
        {(variant, padding) => (
          <Specimen width={200}>
            <Card
              title="Noorderlicht"
              description="In service"
              actions={<Badge appearance="count">{4}</Badge>}
              footer={<Button size="sm">Open</Button>}
              variant={variant}
              padding={padding}
            >
              <Text>640 people and 84 cars.</Text>
            </Card>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="A card that people press" rows={['card', 'selected']} columns={looks}>
        {(kind, look) => (
          <Specimen width={200}>
            <ForceLook look={look} slot={look === 'focus' ? 'card-link' : 'card'}>
              <Card
                title="Meridiaan"
                description="Berth 4"
                onClick={nothing}
                selected={kind === 'selected'}
                actions={<Button size="sm">Call</Button>}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="With a picture" note="The picture comes last for who listens. In a row the feet stand on one line.">
        <Specimen width={720}>
          <Grid columns={3} minWidth="xs">
            {(['A ferry', 'Why eleven cars had to stay behind on the quay', 'Nothing to see'] as const).map(
              (title, index) => (
                <Card
                  key={title}
                  title={title}
                  description={index === 1 ? undefined : 'Two lines about it, which say enough.'}
                  href="#card"
                  footer={index === 2 ? undefined : <Text variant="caption">4 min to read</Text>}
                  media={
                    <Image
                      flush
                      alt=""
                      width={1600}
                      height={900}
                      src={
                        index === 2 ? null : `${import.meta.env.BASE_URL}pictures/${index ? 'harbour' : 'ferry'}.svg`
                      }
                    />
                  }
                />
              ),
            )}
          </Grid>
        </Specimen>
      </Panel>
      <Panel title="Without a title, and with long words">
        <Specimen width={240}>
          <Card>
            <DescriptionList items={[{ label: 'Berth', value: '4' }]} />
          </Card>
        </Specimen>
        <Specimen width={240}>
          <Card
            title="Fahrplanabweichungsbenachrichtigungseinstellungen"
            description="Für jede Überfahrt zwischen Veldhaven und Kråkvik"
            href="#card"
          />
        </Specimen>
      </Panel>
    </>
  );
}
