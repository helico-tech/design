import { Checkbox, Label, Select, Slider, Stack, Switch, TextField } from '@helico-tech/ui';
import { Matrix, Panel, Specimen } from '../../kit/matrix';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

const kinds = ['plain', 'required', 'optional', 'long'] as const;

export default function LabelKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Above a control" rows={kinds} columns={['on', 'disabled']}>
        {(kind, state) => (
          <Specimen width={240}>
            <Stack gap="xs">
              <Label
                htmlFor={`ship-${kind}-${state}`}
                required={kind === 'required'}
                optional={kind === 'optional'}
                disabled={state === 'disabled'}
              >
                {kind === 'long' ? 'Name of the ship as it is painted on the bow' : 'Ship'}
              </Label>
              <TextField
                id={`ship-${kind}-${state}`}
                defaultValue="Meridiaan"
                required={kind === 'required'}
                disabled={state === 'disabled'}
              />
            </Stack>
          </Specimen>
        )}
      </Matrix>
      <Panel title="Beside a control" note="A click on the words focuses the control, or presses it.">
        <Specimen width={320}>
          <Stack>
            <Stack direction="row" gap="sm" align="center" justify="between">
              <Label htmlFor="lights">Harbour lights</Label>
              <Switch id="lights" defaultChecked />
            </Stack>
            <Stack direction="row" gap="sm" align="center">
              <Checkbox id="papers" defaultChecked />
              <Label htmlFor="papers">Papers are complete</Label>
            </Stack>
            <Stack direction="row" gap="sm" align="center">
              <Label htmlFor="port">Port</Label>
              <Select id="port" items={ports} defaultValue="veldhaven" />
            </Stack>
            <Stack direction="row" gap="sm" align="center">
              <Label htmlFor="load">Load</Label>
              <Slider id="load" defaultValue={40} unit="t" showValue />
            </Stack>
          </Stack>
        </Specimen>
      </Panel>
    </>
  );
}
