import { CompareSlider } from '@helico-tech/ui';
import { harbourBefore, harbourAfter } from '../../data/file-demo';
import { ForceLook, lookOf, Matrix, Specimen } from '../../kit/matrix';

export default function CompareSliderKit(): React.ReactElement {
  return (
    <Matrix
      title="Before and after"
      rows={['horizontal', 'vertical']}
      columns={['rest', 'focus', 'dragging', 'disabled']}
    >
      {(orientation, state) => (
        <Specimen width={240}>
          <ForceLook look={state} slot="compare-thumb">
            <CompareSlider
              before={harbourBefore}
              after={harbourAfter}
              orientation={orientation}
              data-look={lookOf(state)}
              disabled={state === 'disabled'}
            />
          </ForceLook>
        </Specimen>
      )}
    </Matrix>
  );
}
