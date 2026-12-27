import { Field, InfoTip, Link, Stack, Text, TextField } from '@helico-tech/ui';
import { ForceLook, looks, Matrix, Panel, Specimen } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const berth = <InfoTip label="Berth">The place at the quay where the ship lies.</InfoTip>;

export default function InfoTipKit(): React.ReactElement {
  return (
    <>
      <Matrix title="States" rows={['info']} columns={looks}>
        {(_, look) => (
          <ForceLook look={look} slot="info-tip">
            {berth}
          </ForceLook>
        )}
      </Matrix>
      <Panel title="Real use">
        <Specimen width={320}>
          <Stack>
            <Stack direction="row" gap="xs" align="center">
              <Text>Berth</Text>
              {berth}
            </Stack>
            <Field label="Draught" description="In metres. What people must know stands here, and not behind a button.">
              <TextField defaultValue="5.4" />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Open">
        <Scene id="info-tip/open" height={240} />
      </Panel>
    </>
  );
}

export const scenes = {
  open: () => (
    <PressOnce name="About Berth">
      <Stack align="center" justify="end">
        <Stack direction="row" gap="xs" align="center">
          <Text>Berth</Text>
          <InfoTip label="Berth" side="bottom">
            The place at the quay where the ship lies. <Link href="#berths">All berths</Link>
          </InfoTip>
        </Stack>
      </Stack>
    </PressOnce>
  ),
};
