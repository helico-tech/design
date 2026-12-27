import { Image } from '@helico-tech/ui';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';

const at = (name: string): string => `${import.meta.env.BASE_URL}pictures/${name}.svg`;
const size = { width: 1600, height: 900 };

export default function ImageKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Specimen width={480}>
          <Image src={at('ferry')} alt="A ferry at sea in the evening" caption="The Meridiaan off Skarholm" {...size} />
        </Specimen>
      </Panel>
      <Matrix title="Another shape than the picture" rows={['cover', 'contain']} columns={['square', 'wide']}>
        {(fit, shape) => (
          <Specimen width={240}>
            <Image src={at('harbour')} alt="Houses" fit={fit} ratio={shape === 'square' ? 1 : 3} {...size} />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="States" rows={['picture']} columns={['there', 'flush', 'loading', 'missing', 'broken']}>
        {(_, state) => (
          <Specimen width={160}>
            <ForceLook look={state} slot="image">
              <Image
                src={state === 'missing' ? null : at(state === 'broken' ? 'not-there' : 'crane')}
                alt="A crane lifts a container"
                flush={state === 'flush'}
                {...size}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
    </>
  );
}
