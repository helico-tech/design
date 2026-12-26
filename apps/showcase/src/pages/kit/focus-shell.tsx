import { Button, ButtonLink, Checkbox, Field, FocusShell, Form, Stack, TextField } from '@helico-tech/ui';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const legal = (
  <>
    <ButtonLink href="#terms" variant="ghost" size="sm">
      Terms
    </ButtonLink>
    <ButtonLink href="#privacy" variant="ghost" size="sm">
      Privacy
    </ButtonLink>
  </>
);

export const scenes = {
  'sign-in': () => (
    <FocusShell title="Sign in" description="With the address of your work." brand="Veldhaven Ferries" legal={legal}>
      <Form>
        <Stack gap="lg">
          <Field label="Mail address" name="mail" orientation="vertical">
            <TextField type="email" autoComplete="username" />
          </Field>
          <Button type="submit" variant="primary">
            Next
          </Button>
        </Stack>
      </Form>
    </FocusShell>
  ),
  'long-task': () => (
    <FocusShell
      title="Choose a password for the crew of Noorderlicht"
      description="You use it on every ship. Nobody else can see it, also not the harbour master."
      brand="Veldhaven Ferries"
      legal="We keep your address as long as you work for us. The rules are in the handbook on board."
    >
      <Form>
        <Stack gap="lg">
          <Field label="New password" name="password" orientation="vertical" description="At least 12 characters.">
            <TextField type="password" autoComplete="new-password" />
          </Field>
          <Field label="Again" name="again" orientation="vertical" error="The two are not the same.">
            <TextField type="password" autoComplete="new-password" defaultValue="winter" />
          </Field>
          <Checkbox label="Stay signed in on this computer" />
          <Button type="submit" variant="primary">
            Save and go on
          </Button>
          <Button variant="ghost">Not now</Button>
        </Stack>
      </Form>
    </FocusShell>
  ),
};

export default function FocusShellKit(): React.ReactElement {
  return (
    <Panel title="Pages" note="Each one is a window of its own: wide, on a phone, and in a window that is too low.">
      <Scene id="focus-shell/sign-in" height={640} />
      <Scene id="focus-shell/sign-in" height={480} width={390} />
      <Scene id="focus-shell/long-task" height={320} />
      <Scene id="focus-shell/long-task" height={640} width={390} />
    </Panel>
  );
}
