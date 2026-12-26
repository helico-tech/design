import { IconButton, Stack } from '@helico-tech/ui';
import { Bold, Trash2 } from 'lucide-react';
import { lookOf, looks, Matrix, Panel } from '../../kit/matrix';

const kinds = {
  ghost: { variant: 'ghost', tone: 'neutral' },
  secondary: { variant: 'secondary', tone: 'neutral' },
  primary: { variant: 'primary', tone: 'neutral' },
  'ghost danger': { variant: 'ghost', tone: 'danger' },
  'secondary danger': { variant: 'secondary', tone: 'danger' },
  'primary danger': { variant: 'primary', tone: 'danger' },
} as const;

export default function IconButtonKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Variants and states"
        rows={Object.keys(kinds) as (keyof typeof kinds)[]}
        columns={[...looks, 'pressed', 'disabled', 'loading']}
      >
        {(kind, state) => (
          <IconButton
            {...kinds[kind]}
            label={kinds[kind].tone === 'danger' ? 'Delete' : 'Bold'}
            icon={kinds[kind].tone === 'danger' ? <Trash2 /> : <Bold />}
            data-look={lookOf(state)}
            pressed={state === 'pressed' ? true : undefined}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          />
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['ghost', 'secondary', 'primary']}>
        {(size, variant) => <IconButton size={size} variant={variant} label="Bold" icon={<Bold />} />}
      </Matrix>
      <Panel title="Tooltip" note="Point at a button: the first tooltip waits, its neighbours follow at once.">
        <Stack direction="row" gap="xs">
          <IconButton label="Bold" shortcut="⌘B" icon={<Bold />} />
          <IconButton label="Delete" shortcut="⌫" icon={<Trash2 />} />
        </Stack>
      </Panel>
    </>
  );
}
