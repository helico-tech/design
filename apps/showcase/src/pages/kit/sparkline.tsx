import { Sparkline } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const points = {
  rising: [12, 14, 13, 18, 22, 21, 27, 33, 31, 38, 44, 48],
  'with a gap': [30, 34, 28, null, null, 22, 25, 31, 36, 30, 28, 26],
  'below zero': [4, 6, 2, -3, -6, -2, 1, 5, 7, 3, -1, 2],
  'all the same': [5, 5, 5, 5, 5, 5],
  'one value': [5],
  nothing: [],
} as const;
const rows = ['rising', 'with a gap', 'below zero', 'all the same', 'one value', 'nothing'] as const;

export default function SparklineKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Types" rows={rows} columns={['line', 'area', 'bar']}>
        {(row, type) => <Sparkline label={`Bookings, ${row}`} points={points[row]} type={type} />}
      </Matrix>
      <Panel title="In a colour, and today is not over">
        <Specimen width={160}>
          <Sparkline incomplete label="Bookings, rising" points={points.rising} color="blue" />
        </Specimen>
        <Specimen width={160}>
          <Sparkline incomplete label="Bookings, rising" points={points.rising} type="bar" color="teal" />
        </Specimen>
        <Specimen width={160}>
          <Sparkline label="Errors, rising" points={points.rising} type="area" color="danger" />
        </Specimen>
      </Panel>
    </>
  );
}
