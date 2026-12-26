import { NumberField, Stack, TextArea, TextField } from '@helico-tech/ui';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

const appearances = ['form', 'plain', 'cell', 'chip'] as const;
const kinds = ['text', 'search', 'number', 'area'] as const;
const states = ['rest', 'hover', 'focus', 'invalid', 'read-only', 'disabled'] as const;

interface OneProps {
  kind: (typeof kinds)[number];
  appearance?: (typeof appearances)[number];
  size?: 'lg' | 'md' | 'sm' | 'xs';
  state?: string;
}

function One({ kind, appearance, size, state = 'rest' }: OneProps): React.ReactElement {
  const shared = {
    'aria-label': `${kind} ${appearance ?? size ?? ''} ${state}`,
    appearance,
    size,
    'data-look': lookOf(state === 'wrong' ? 'focus' : state),
    invalid: state === 'invalid' || state === 'wrong',
    readOnly: state === 'read-only',
    disabled: state === 'disabled',
  };
  if (kind === 'number') return <NumberField {...shared} defaultValue={18} unit="knots" />;
  if (kind === 'area') return <TextArea {...shared} minRows={2} defaultValue="Crane out of order." />;
  return <TextField {...shared} type={kind} defaultValue="Meridiaan" />;
}

/** The box that every field with text in it shares. Apps never use it by itself. */
export default function FieldFrameKit(): React.ReactElement {
  return (
    <>
      {appearances.map((appearance) => (
        <Matrix
          key={appearance}
          title={`Appearance: ${appearance}`}
          note={
            appearance === 'plain' ? 'For a title or a comment that people edit in place: no edge at rest.' : undefined
          }
          rows={kinds}
          columns={states}
        >
          {(kind, state) => (
            <Specimen width={160}>
              <One kind={kind} appearance={appearance} state={state} />
            </Specimen>
          )}
        </Matrix>
      ))}
      <Matrix title="Wrong, with the focus" rows={kinds} columns={appearances}>
        {(kind, appearance) => (
          <Specimen width={160}>
            <One kind={kind} appearance={appearance} state="wrong" />
          </Specimen>
        )}
      </Matrix>
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={kinds}>
        {(size, kind) => (
          <Specimen width={160}>
            <One kind={kind} size={size} />
          </Specimen>
        )}
      </Matrix>
      <Matrix
        title="Sizes of plain"
        note="The largest is the title of a page."
        rows={['xs', 'sm', 'md', 'lg']}
        columns={kinds}
      >
        {(size, kind) => (
          <Specimen width={160}>
            <One kind={kind} size={size} appearance="plain" />
          </Specimen>
        )}
      </Matrix>
      <Panel title="One frame for every field with text in it">
        <Specimen width={320}>
          <Stack>
            <TextField aria-label="Ship" placeholder="Name of the ship" />
            <TextField aria-label="Find" type="search" placeholder="Search" />
            <NumberField aria-label="Speed" placeholder="0" unit="knots" />
            <TextArea aria-label="Note" placeholder="What the next shift must know" />
          </Stack>
        </Specimen>
      </Panel>
    </>
  );
}
