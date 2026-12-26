import { Button, ButtonLink, Stack } from '@helico-tech/ui';
import { Plus, Ship } from 'lucide-react';
import { lookOf, looks, Matrix, Panel, Specimen } from '../../kit/matrix';

const kinds = {
  secondary: { variant: 'secondary', tone: 'neutral' },
  primary: { variant: 'primary', tone: 'neutral' },
  ghost: { variant: 'ghost', tone: 'neutral' },
  'secondary danger': { variant: 'secondary', tone: 'danger' },
  'primary danger': { variant: 'primary', tone: 'danger' },
  'ghost danger': { variant: 'ghost', tone: 'danger' },
} as const;

export default function ButtonKit(): React.ReactElement {
  return (
    <>
      <Matrix
        title="Variants and states"
        rows={Object.keys(kinds) as (keyof typeof kinds)[]}
        columns={[...looks, 'disabled', 'loading']}
      >
        {(kind, state) => (
          <Button
            {...kinds[kind]}
            data-look={lookOf(state)}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          >
            Add crossing
          </Button>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['text', 'icon', 'icon at the end', 'primary']}>
        {(size, kind) => (
          <Button
            size={size}
            variant={kind === 'primary' ? 'primary' : 'secondary'}
            icon={kind === 'icon' || kind === 'primary' ? <Plus /> : undefined}
            iconEnd={kind === 'icon at the end' ? <Ship /> : undefined}
          >
            Add crossing
          </Button>
        )}
      </Matrix>
      <Panel
        title="Long and foreign text"
        note="With no room a name is cut at the end or goes on to the next line, as the design wants it."
      >
        <Specimen width={160} lang="de">
          <Button icon={<Plus />}>Fahrplanabweichungsbenachrichtigung senden</Button>
        </Specimen>
        <Stack direction="row" wrap>
          <Button variant="primary">إضافة رحلة</Button>
          <Button>便を追加</Button>
        </Stack>
      </Panel>
      <Panel title="Link" note="A real link, for a step to another page. It can open in a new tab.">
        <Stack direction="row" wrap>
          <ButtonLink href="#timetable">Open the timetable</ButtonLink>
          <ButtonLink href="#tickets" variant="primary" icon={<Ship />}>
            Buy a ticket
          </ButtonLink>
        </Stack>
      </Panel>
    </>
  );
}
