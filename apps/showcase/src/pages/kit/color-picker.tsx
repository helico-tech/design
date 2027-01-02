import { ColorPicker } from '@helico-tech/ui';
import { paints as swatches } from '../../data/file-demo';
import { ForceLook, Matrix, Specimen } from '../../kit/matrix';

export default function ColorPickerKit(): React.ReactElement {
  return (
    <Matrix
      title="Colour formats"
      rows={['hex', 'rgb', 'hsl', 'oklch']}
      columns={['rest', 'focus', 'dragging', 'invalid text']}
    >
      {(format, state) => (
        <Specimen width={240}>
          <ForceLook look={state} slot="slider-thumb" only={0}>
            <ForceLook slot="color-picker" look={state}>
              <ColorPicker
                format={format}
                alpha
                defaultValue={state === 'invalid text' ? 'not a colour' : swatches[0].value}
                swatches={swatches}
              />
            </ForceLook>
          </ForceLook>
        </Specimen>
      )}
    </Matrix>
  );
}
