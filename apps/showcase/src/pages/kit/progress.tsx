import { Progress } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const values = { nothing: 0, some: 40, complete: 100, 'nobody knows': null } as const;
const states = ['nothing', 'some', 'complete', 'nobody knows'] as const;

export default function ProgressKit(): React.ReactElement {
  return (
    <>
      <Matrix title="A bar" rows={states} columns={['sm', 'md', 'lg']}>
        {(state, size) => (
          <Specimen width={200}>
            <Progress label="Sending the list" value={values[state]} size={size} />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="A ring" rows={states} columns={['sm', 'md', 'lg']}>
        {(state, size) => (
          <Progress aria-label="Sending the list" value={values[state]} size={size} shape="ring" showValue="none" />
        )}
      </Matrix>
      <Panel title="Words">
        <Specimen width={240}>
          <Progress label="Sending to the ships" value={3} max={12} showValue="total" />
        </Specimen>
        <Specimen width={240}>
          <Progress label="Sending to the ships" value={3} max={12} showValue="total" shape="ring" />
        </Specimen>
        <Specimen width={240}>
          <Progress aria-label="Sending to the ships" value={25} />
        </Specimen>
        <Specimen width={160}>
          <Progress label="Fahrplanübertragungsfortschritt" value={1512} max={2640} showValue="total" />
        </Specimen>
      </Panel>
    </>
  );
}
