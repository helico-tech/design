import { Dropzone } from '@helico-tech/ui';
import { ForceLook, lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

export default function DropzoneKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Drop area"
        rows={['md', 'xs', 'sm', 'lg']}
        columns={['rest', 'hover', 'focus', 'disabled', 'invalid', 'target']}
      >
        {(size, state) => (
          <Specimen width={240}>
            <ForceLook look={lookOf(state) ?? 'rest'} slot="button">
              <Dropzone
                size={size}
                accept="image/*"
                data-look={state === 'target' ? 'target' : lookOf(state)}
                disabled={state === 'disabled'}
                invalid={state === 'invalid'}
              />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Page target">
        <Dropzone scope="page" multiple />
      </Panel>
    </>
  );
}
