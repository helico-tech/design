import { AspectRatio, Card, Text } from '@helico-tech/ui';
import { Matrix, Specimen } from '../../kit/matrix';

const ratios = { '16 to 9': 16 / 9, '4 to 3': 4 / 3, square: 1, '3 to 4': 3 / 4 };

export default function AspectRatioKit(): React.ReactElement {
  return (
    <Matrix title="Shapes" rows={['one']} columns={Object.keys(ratios) as (keyof typeof ratios)[]}>
      {(_, name) => (
        <Specimen width={160}>
          <AspectRatio ratio={ratios[name]}>
            <Card>
              <Text>{name}</Text>
            </Card>
          </AspectRatio>
        </Specimen>
      )}
    </Matrix>
  );
}
