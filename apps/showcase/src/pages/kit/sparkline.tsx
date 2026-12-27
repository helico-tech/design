import { Sparkline, Text } from '@helico-tech/ui';
import { numbersFrom } from '../../data/metrics';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const points = {
  rising: [12, 14, 13, 18, 22, 21, 27, 33, 31, 38, 44, 48],
  'with a gap': [30, 34, 28, null, null, 22, 25, null, 36, null, 28, 26],
  'below zero': [4, 6, 2, -3, -6, -2, 1, 5, 7, 3, -1, 2],
  'all the same': [5, 5, 5, 5, 5, 5],
  'only zero': [0, 0, 0, 0, 0, 0],
  'one value': [5],
  nothing: [],
} as const;
const rows = ['rising', 'with a gap', 'below zero', 'all the same', 'only zero', 'one value', 'nothing'] as const;

const next = numbersFrom(3);
const year = Array.from({ length: 365 }, (_, day) => 40 - 30 * Math.cos((day / 365) * Math.PI * 2) + next() * 25);

export default function SparklineKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Types" rows={rows} columns={['line', 'area', 'bar']}>
        {(row, type) => <Sparkline label={`Bookings, ${row}`} points={points[row]} type={type} />}
      </Matrix>
      <Panel title="In a line of text, and a year of days">
        <Specimen width={240}>
          <Text>
            Bookings <Sparkline label={null} points={points.rising} /> rose for the third week.
          </Text>
        </Specimen>
        <Specimen width={240}>
          <Sparkline label="Bookings of a year, highest in July" points={year} type="bar" />
        </Specimen>
        <Specimen width={240}>
          <Sparkline label="Bookings of a year, highest in July" points={year} type="area" />
        </Specimen>
      </Panel>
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
