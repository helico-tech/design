import { Steps, type Step } from '@helico-tech/ui';
import { ForceLook, Matrix, Specimen } from '../../kit/matrix';

const steps: readonly Step[] = [
  { id: 'route', label: 'Route', interactive: true, complete: true },
  { id: 'travelers', label: 'Travelers', interactive: true },
  { id: 'details', label: 'Details', invalid: true, interactive: true },
  { id: 'payment', label: 'Payment', disabled: true },
];

export default function StepsKit(): React.ReactElement {
  return (
    <Matrix title="Booking" rows={['line', 'list', 'numbers']} columns={['hover', 'focus']}>
      {(layout, look) => (
        <Specimen width={320}>
          <ForceLook slot="steps-step" only={0} look={look}>
            <Steps
              steps={steps}
              defaultCurrent="travelers"
              layout={layout}
              orientation={layout === 'list' ? 'vertical' : 'horizontal'}
            />
          </ForceLook>
        </Specimen>
      )}
    </Matrix>
  );
}
