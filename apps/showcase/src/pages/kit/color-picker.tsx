import { ColorPicker } from '@helico-tech/ui';
import { ForceLook, Matrix, Specimen } from '../../kit/matrix';

const swatches = [{ value: 'hsl(165 34% 40%)', label: 'Sea glass' }];

export default function ColorPickerKit(): React.ReactElement {
  return (
    <Matrix title="Colour formats" rows={['hex', 'rgb', 'hsl', 'oklch']} columns={['rest', 'focus', 'dragging']}>
      {(format, state) => (
        <Specimen width={240}>
          <ForceLook look={state} slot="slider-thumb" only={0}>
            <ColorPicker
              format={format}
              alpha
              defaultValue={swatches[0]!.value}
              swatches={swatches}
              data-look={state}
            />
          </ForceLook>
        </Specimen>
      )}
    </Matrix>
  );
}
