import { Stack, Text, TextField } from '@helico-tech/ui';
import { Ship } from 'lucide-react';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

const states = ['empty', 'filled', 'focus', 'invalid', 'read-only', 'disabled'] as const;

const notes: Partial<Record<string, string>> = {
  cell: 'Has no frame at rest: the grid around it draws the lines.',
  plain: 'For words that people edit in place. They stand below the words around them.',
};

export default function TextFieldKit(): React.ReactElement {
  return (
    <>
      {(['form', 'cell', 'chip', 'plain'] as const).map((appearance) => (
        <Matrix
          key={appearance}
          title={`Appearance: ${appearance}`}
          note={notes[appearance]}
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
      <Panel title="A title and a comment that people edit in place">
        <Specimen width={320}>
          <Stack gap="xs">
            <TextField aria-label="Title" appearance="plain" size="lg" defaultValue="Crossing 214 to Sundholm" />
            <TextField aria-label="Comment" appearance="plain" placeholder="Add a comment" />
            <Text tone="secondary">Changed by Tomasz Wilk at 09:40</Text>
          </Stack>
        </Specimen>
      </Panel>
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
