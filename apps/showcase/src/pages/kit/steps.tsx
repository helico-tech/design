import { Steps, type Step } from '@helico-tech/ui';
import { ForceLook, Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const looks = ['rest', 'hover', 'focus'];
/** Each state by itself, on the step that is open and on another one. */
const states = ['complete', 'invalid', 'disabled'] as const;
const many: readonly Step[] = ['Ticket', 'People', 'Program', 'Hotel', 'Meals', 'Payment', 'Check'].map(
  (label, index) => ({ id: label, label, interactive: true, complete: index < 1 }),
);
const steps: readonly Step[] = [
  { id: 'route', label: 'Route', interactive: true, complete: true },
  { id: 'travelers', label: 'Travelers', interactive: true },
  { id: 'details', label: 'Details', invalid: true, interactive: true },
  { id: 'payment', label: 'Payment', disabled: true },
];

const layouts = ['line', 'list', 'numbers'] as const;
const turn = (layout: (typeof layouts)[number]): 'horizontal' | 'vertical' =>
  layout === 'list' ? 'vertical' : 'horizontal';

export default function StepsKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Booking" rows={layouts} columns={looks}>
        {(layout, look) => (
          <Specimen width={320}>
            <ForceLook slot="steps-step" only={0} look={look}>
              <Steps steps={steps} defaultCurrent="travelers" layout={layout} orientation={turn(layout)} />
            </ForceLook>
          </Specimen>
        )}
      </Matrix>
      <Matrix title="States" note="On the step that is open and on the one after it." rows={layouts} columns={states}>
        {(layout, state) => (
          <Specimen width={320}>
            <Steps
              steps={['Route', 'Travelers', 'Payment'].map((label, index) => ({
                id: label,
                label,
                interactive: true,
                [state]: index < 2,
              }))}
              defaultCurrent="Route"
              layout={layout}
              orientation={turn(layout)}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="Seven on a phone">
        <Scene id="steps/phone" width={390} height={320} />
      </Panel>
    </>
  );
}

export const scenes = {
  phone: () => <Steps steps={many} defaultCurrent="People" />,
};
