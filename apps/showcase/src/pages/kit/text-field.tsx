import { Stack, TextField } from '@helico-tech/ui';
import { Ship } from 'lucide-react';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

const states = ['empty', 'filled', 'focus', 'invalid', 'read-only', 'disabled'] as const;

export default function TextFieldKit(): React.ReactElement {
  return (
    <>
      {(['form', 'cell', 'chip'] as const).map((appearance) => (
        <Matrix
          key={appearance}
          title={`Appearance: ${appearance}`}
          note={appearance === 'cell' ? 'Has no frame at rest: the grid around it draws the lines.' : undefined}
          rows={['text', 'search']}
          columns={states}
        >
          {(kind, state) => (
            <Specimen width={160}>
              <TextField
                aria-label={`${appearance} ${kind} ${state}`}
                type={kind}
                appearance={appearance}
                placeholder={kind === 'search' ? 'Search' : 'Port'}
                defaultValue={state === 'empty' ? undefined : 'Sundholm'}
                data-look={lookOf(state)}
                invalid={state === 'invalid'}
                readOnly={state === 'read-only'}
                disabled={state === 'disabled'}
              />
            </Specimen>
          )}
        </Matrix>
      ))}
      <Matrix title="Sizes" rows={['xs', 'sm', 'md', 'lg']} columns={['text', 'prefix', 'suffix', 'search']}>
        {(size, kind) => (
          <Specimen width={160}>
            <TextField
              aria-label={`${size} ${kind}`}
              size={size}
              type={kind === 'search' ? 'search' : 'text'}
              prefix={kind === 'prefix' ? <Ship /> : undefined}
              suffix={kind === 'suffix' ? 'knots' : undefined}
              defaultValue={kind === 'suffix' ? '18.5' : 'Sundholm'}
            />
          </Specimen>
        )}
      </Matrix>
      <Panel title="Long and foreign text">
        <Specimen width={240}>
          <Stack>
            <TextField aria-label="Long" defaultValue="Sofie Lindqvist-Børgesen, harbour office Veldhaven" />
            <TextField aria-label="Arabic" defaultValue="ليلى حداد" clearable />
            <TextField aria-label="Password" type="password" defaultValue="not a real one" />
          </Stack>
        </Specimen>
      </Panel>
    </>
  );
}
