import { SwatchPicker } from '@helico-tech/ui';
import { ForceLook, Matrix, Specimen } from '../../kit/matrix';

const colors = [
  { value: 'rgb(65 124 148)', label: 'Harbour blue' },
  { value: 'oklch(73% 0.13 68)', label: 'Clay' },
  { value: 'hsl(165 34% 40%)', label: 'Sea glass', disabled: true },
];

export default function SwatchPickerKit(): React.ReactElement {
  return (
    <Matrix title="Named palettes" rows={['circle', 'square']} columns={['md', 'sm']}>
      {(shape, size) => (
        <Specimen width={240}>
          <ForceLook look="focus" slot="swatch-option" only={1}>
            <SwatchPicker
              aria-label="Paint"
              shape={shape}
              size={size}
              colors={colors}
              defaultValue={colors[0]!.value}
              allowNone
            />
          </ForceLook>
        </Specimen>
      )}
    </Matrix>
  );
}
