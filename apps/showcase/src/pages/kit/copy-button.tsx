import { CopyButton, Stack, Text } from '@helico-tech/ui';
import { ForceLook, Matrix, Panel } from '../../kit/matrix';

export default function CopyButtonKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use">
        <Stack direction="row" align="center" gap="sm">
          <Text>SK112-7F3K</Text>
          <CopyButton value="SK112-7F3K" label="Copy the booking number" />
        </Stack>
      </Panel>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['icon', 'words', 'disabled']}>
        {(size, column) => (
          <CopyButton value="SK112-7F3K" size={size} showLabel={column === 'words'} disabled={column === 'disabled'} />
        )}
      </Matrix>
      <Panel title="After the press">
        <ForceLook look="complete" slot="copy-button">
          <CopyButton value="SK112-7F3K" />
          <CopyButton value="SK112-7F3K" showLabel />
        </ForceLook>
      </Panel>
    </>
  );
}
