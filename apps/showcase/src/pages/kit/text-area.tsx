import { Field, Stack, Text, TextArea, TextField } from '@helico-tech/ui';
import { lookOf, Matrix, Panel, Specimen } from '../../kit/matrix';

const note = 'The crane on the north quay is out of order until Monday.';
const states = ['empty', 'filled', 'focus', 'invalid', 'read-only', 'disabled'] as const;

export default function TextAreaKit(): React.ReactElement {
  return (
    <>
      <Matrix title="Appearance and state" rows={['form', 'cell', 'chip', 'plain']} columns={states}>
        {(appearance, state) => (
          <Specimen width={160}>
            <TextArea
              aria-label={`${appearance} ${state}`}
              appearance={appearance}
              minRows={2}
              placeholder="Note"
              defaultValue={state === 'empty' ? undefined : note}
              data-look={lookOf(state)}
              invalid={state === 'invalid'}
              readOnly={state === 'read-only'}
              disabled={state === 'disabled'}
            />
          </Specimen>
        )}
      </Matrix>
      <Matrix
        title="Sizes"
        note="The first line stands as high as the one line of a text field."
        rows={['xs', 'sm', 'md', 'lg']}
        columns={['text area', 'with a count', 'text field']}
      >
        {(size, kind) => (
          <Specimen width={240}>
            {kind === 'text field' ? (
              <TextField aria-label={`${size} ${kind}`} size={size} defaultValue={note} />
            ) : (
              <TextArea
                aria-label={`${size} ${kind}`}
                size={size}
                minRows={2}
                defaultValue={note}
                showCount={kind === 'with a count'}
                maxLength={200}
              />
            )}
          </Specimen>
        )}
      </Matrix>
      <Panel title="How it grows" note="From `minRows` to `maxRows` lines. Then it scrolls.">
        <Specimen width={240}>
          <Stack>
            <TextArea aria-label="Three lines" placeholder="Three lines, also when it is empty" />
            <TextArea aria-label="Four lines at most" minRows={1} maxRows={4} defaultValue={`${note}\n`.repeat(4)} />
          </Stack>
        </Specimen>
        <Specimen width={240}>
          <Stack>
            <TextArea aria-label="Fixed" autoGrow={false} defaultValue={note} />
            <Text variant="caption" tone="secondary">
              With `autoGrow={'{false}'}` people drag the corner.
            </Text>
          </Stack>
        </Specimen>
      </Panel>
      <Panel
        title="How much is used"
        note="A screen reader says it when the field gets the focus, not while people type."
      >
        <Specimen width={240}>
          <Stack>
            <TextArea aria-label="With a limit" showCount maxLength={200} defaultValue={note} />
            <TextArea aria-label="Without a limit" showCount defaultValue={note} />
            <TextArea aria-label="Disabled" showCount maxLength={200} disabled defaultValue={note} />
          </Stack>
        </Specimen>
        <Specimen width={240}>
          <Stack>
            <Field label="Report" description="The harbour office reads it." required>
              <TextArea showCount maxLength={200} />
            </Field>
            <Field label="Reason" error="Say why the ship has to wait.">
              <TextArea minRows={2} />
            </Field>
          </Stack>
        </Specimen>
      </Panel>
      <Panel title="Long and foreign text">
        <Specimen width={240}>
          <Stack>
            <TextArea
              aria-label="One long word"
              defaultValue="Rindfleischetikettierungsüberwachungsaufgabenübertragungsgesetz"
            />
            <TextArea aria-label="Arabic" dir="rtl" defaultValue="الرافعة على الرصيف الشمالي معطلة حتى يوم الاثنين." />
          </Stack>
        </Specimen>
      </Panel>
    </>
  );
}
