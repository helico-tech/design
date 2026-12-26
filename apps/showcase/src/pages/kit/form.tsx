import { Button, Field, Form, FormSection, Select, Stack, Text, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { Panel, Specimen } from '../../kit/matrix';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];

export default function FormKit(): React.ReactElement {
  const [sent, setSent] = React.useState('');
  return (
    <Panel
      title="Real use"
      note="Add ship does nothing until every field is right. The first wrong one gets the focus."
    >
      <Specimen width={480}>
        <Form
          onFormSubmit={({ ship, cars, port }) => setSent(`Sent: ${ship}, ${cars} cars, ${port}.`)}
          onReset={() => setSent('')}
        >
          <FormSection
            title="New ship"
            footer={
              <Stack direction="row" gap="sm">
                <Button type="reset">Reset</Button>
                <Button type="submit" variant="primary">
                  Add ship
                </Button>
              </Stack>
            }
          >
            <Field label="Name" name="ship" required>
              <TextField />
            </Field>
            <Field
              label="Cars"
              name="cars"
              validate={(value) => (/^\d+$/.test(String(value)) ? null : 'Enter a whole number.')}
            >
              <TextField inputMode="numeric" defaultValue="many" />
            </Field>
            <Field label="Home port" name="port">
              <Select items={ports} defaultValue="veldhaven" />
            </Field>
          </FormSection>
        </Form>
      </Specimen>
      <Text tone="secondary">{sent || 'Nothing sent yet.'}</Text>
    </Panel>
  );
}
