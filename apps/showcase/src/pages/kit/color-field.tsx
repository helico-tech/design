import { ColorField, Field } from '@helico-tech/ui';
import { paints as swatches } from '../../data/file-demo';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

export default function ColorFieldKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Colour fields"
        rows={['form', 'cell', 'chip', 'plain']}
        columns={['rest', 'focus', 'hover', 'invalid', 'empty', 'disabled', 'read-only']}
      >
        {(appearance, state) => (
          <Specimen width={240}>
            <ColorField
              aria-label="Paint"
              appearance={appearance}
              defaultValue={state === 'invalid' ? 'not a colour' : state === 'empty' ? '' : swatches[0].value}
              data-look={lookOf(state)}
              disabled={state === 'disabled'}
              readOnly={state === 'read-only'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['md', 'xs', 'sm', 'lg']} columns={['one']}>
        {(size) => (
          <Specimen width={200}>
            <ColorField aria-label="Paint" size={size} defaultValue={swatches[0].value} />
          </Specimen>
        )}
      </Matrix>
      <Panel title="Open">
        <Scene id="color-field/picker" height={480} />
      </Panel>
    </>
  );
}

export const scenes = {
  picker: () => (
    <Field label="Paint">
      <ColorField defaultOpen defaultValue={swatches[0].value} swatches={swatches} alpha />
    </Field>
  ),
};
