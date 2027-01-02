import { SwatchPicker } from '@helico-tech/ui';
import { paints } from '../../data/file-demo';
import { ForceLook, Matrix, Specimen } from '../../kit/matrix';

const colors = paints.map(({ value, label }, index) => ({ value, label, disabled: index === 2 }));

export default function SwatchPickerKit(): React.ReactElement {
  return (
    <Matrix title="Named palettes" rows={['circle', 'square']} columns={['md', 'sm']}>
      {(shape, size) => (
        <Specimen width={240}>
          <ForceLook look={shape === 'circle' ? 'hover' : 'rest'} slot="swatch-option" only={0}>
            <ForceLook look={shape === 'circle' ? 'focus' : 'rest'} slot="swatch-option" only={1}>
              <SwatchPicker
                aria-label="Paint"
                shape={shape}
                size={size}
                colors={colors}
                defaultValue={colors[0]!.value}
                allowNone
              />
            </ForceLook>
          </ForceLook>
        </Specimen>
      )}
    </Matrix>
  );
}
