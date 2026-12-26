import { Button, Field, Slider, type SliderMark, Stack, TextField } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const speeds: readonly SliderMark[] = [
  { value: 0, label: 'Slow' },
  { value: 25 },
  { value: 50 },
  { value: 75 },
  { value: 100, label: 'Fast' },
];
const days: readonly SliderMark[] = [0, 2, 4, 6, 8].map((value) => ({ value, label: String(value) }));

const states = ['rest', 'hover', 'active', 'focus', 'dragging', 'invalid', 'disabled'] as const;

/** One state, forced, with everything that a person can see at once. */
function stateProps(state: (typeof states)[number]): Record<string, boolean | string> {
  if (state === 'rest') return {};
  if (state === 'invalid' || state === 'disabled') return { [state]: true };
  return state === 'dragging' ? { 'data-dragging': '' } : { 'data-look': state };
}

export default function SliderKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Size and state" rows={states} columns={['md', 'sm', 'with marks']}>
        {(state, column) => (
          <Specimen width={240}>
            <Slider
              aria-label="Load"
              defaultValue={50}
              size={column === 'sm' ? 'sm' : 'md'}
              marks={column === 'with marks' ? speeds : undefined}
              {...stateProps(state)}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix
        title="Value"
        note="The line keeps its length while the number grows. At both ends the handle stays within the slider."
        rows={['0', '8', '60', '100']}
        columns={['with unit', 'small', 'range']}
      >
        {(value, column) => (
          <Specimen width={240}>
            {column === 'range' ? (
              <Slider
                aria-label="Load"
                defaultValue={[Math.max(0, Number(value) - 30), Number(value)]}
                unit="t"
                showValue
              />
            ) : (
              <Slider
                aria-label="Load"
                defaultValue={Number(value)}
                size={column === 'small' ? 'sm' : 'md'}
                unit="t"
                showValue
              />
            )}
          </Specimen>
        )}
      </Matrix>
      <Panel title="Marks" note="The handle still stops at every step. A long name at an end stays within the slider.">
        <Specimen width={320}>
          <Slider aria-label="Speed of the crane" defaultValue={25} step={25} marks={speeds} />
        </Specimen>
        <Specimen width={320}>
          <Slider aria-label="Days at sea" defaultValue={3} max={8} marks={days} unit="days" showValue />
        </Specimen>
        <Specimen width={320}>
          <Slider aria-label="Days in port" defaultValue={[2, 5]} max={8} marks={days} unit="days" showValue />
        </Specimen>
        <Specimen width={320}>
          <Slider aria-label="Days at the yard" defaultValue={6} max={8} marks={days} unit="days" showValue disabled />
        </Specimen>
      </Panel>
      <Panel title="Beside other controls" note="All of them stand on one line.">
        <Specimen width={480}>
          <Stack direction="row" gap="md" align="center">
            <Slider aria-label="Load" defaultValue={40} />
            <TextField aria-label="Load in words" defaultValue="Half full" />
            <Button>Apply</Button>
          </Stack>
        </Specimen>
        <Specimen width={480}>
          <Stack direction="row" gap="md" align="center">
            <Slider aria-label="Load" defaultValue={40} size="sm" />
            <TextField aria-label="Load in words" defaultValue="Half full" size="sm" />
            <Button size="sm">Apply</Button>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="In a field">
        <Specimen width={320}>
          <Stack gap="lg">
            <Field label="Load" description="Of what the ship may carry.">
              <Slider defaultValue={60} unit="%" showValue />
            </Field>
            <Field label="Load" error="The ship lies too deep for this port.">
              <Slider defaultValue={90} unit="%" showValue />
            </Field>
            <Field label="Load" orientation="horizontal">
              <Slider defaultValue={60} unit="%" showValue />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Vertical" note="The parent gives the height.">
        <Scene id="slider/vertical" height={240} />
      </Panel>
    </>
  );
}

export const scenes = {
  vertical: (): React.ReactElement => (
    <Stack direction="row" gap="lg">
      <Specimen height={160}>
        <Slider aria-label="Load" defaultValue={0} orientation="vertical" />
      </Specimen>
      <Specimen height={160}>
        <Slider aria-label="Load" defaultValue={40} orientation="vertical" showValue unit="t" />
      </Specimen>
      <Specimen height={160}>
        <Slider aria-label="Load" defaultValue={[30, 70]} orientation="vertical" size="sm" />
      </Specimen>
      <Specimen height={160}>
        <Slider aria-label="Speed" defaultValue={50} orientation="vertical" marks={speeds} showValue unit="kn" />
      </Specimen>
      <Specimen height={160}>
        <Slider aria-label="Load" defaultValue={100} orientation="vertical" disabled />
      </Specimen>
    </Stack>
  ),
};
