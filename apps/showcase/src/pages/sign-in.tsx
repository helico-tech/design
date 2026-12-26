import { Button, ButtonLink, Checkbox, Field, FocusShell, Form, Stack, Text, TextField } from '@helico-tech/ui';
import { CircleAlert, KeyRound, Waves } from 'lucide-react';
import * as React from 'react';
import { flushSync } from 'react-dom';
import {
  checkCode,
  checkPassword,
  codeMinutes,
  lockSeconds,
  sendCode,
  sendResetLink,
  type SignInAnswer,
} from '../data/accounts';
import { useKept, writeKept } from '../data/kept';
import { pause } from '../data/pause';
import { addressOf, navigate, useAddress, useQueryState } from '../settings';
import { goToApp } from './parts/account';

type Step = 'code' | 'forgot' | 'mail' | 'password' | 'sent';

const atTheDoor: { typed: string; reached: readonly Step[] } = { typed: '', reached: ['mail', 'forgot'] };

/** Apps that people can come back to. An address from a link is never followed as it is. */
const apps: Readonly<Record<string, string>> = { departures: 'Departures', settings: 'Settings', todo: 'To-do' };

const looksLikeMail = (text: string): boolean => /^\S+@\S+\.\S+$/.test(text);
const secondsUntil = (time: number): number => Math.max(0, Math.ceil((time - Date.now()) / 1000));
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The seconds until `time`, drawn again for each of them. */
function useSecondsUntil(time: number): number {
  const [, tick] = React.useReducer((count: number) => count + 1, 0);
  const seconds = secondsUntil(time);
  const running = seconds > 0;
  React.useEffect(() => {
    if (!running) return;
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [running]);
  return seconds;
}

/** Every step starts in its first field. A page in a frame leaves the focus to the page around it. */
function useFocusFirst(): (input: HTMLInputElement | null) => void {
  return React.useCallback((input: HTMLInputElement | null) => {
    if (window.self === window.top) input?.focus();
  }, []);
}

function messageOf(answer: SignInAnswer, wrong: string): string {
  if (answer.kind === 'offline') return 'You are offline. Nothing is lost: try again when the network is back.';
  if (answer.kind === 'locked') return `Too many tries. Wait ${lockSeconds} seconds.`;
  if (answer.kind === 'closed') return `This account was closed on ${answer.since}. Ask the harbour office.`;
  if (answer.kind === 'old') return `This code is older than ${codeMinutes} minutes. Ask for a new one.`;
  if (answer.kind === 'wrong' && answer.triesLeft === 1) return `${wrong} You can try once more.`;
  return wrong;
}

interface Answered {
  errors: Record<string, string> | undefined;
  /** Seconds until the next try. */
  wait: number;
  pending: boolean;
  ask: (question: () => Promise<SignInAnswer>, wrong: string, next: () => void) => void;
}

/** Asks the server one thing at a time, and puts what it has against it at the field `name`. */
function useAnswer(name: string): Answered {
  const [errors, setErrors] = React.useState<Record<string, string>>();
  const [lockedUntil, setLockedUntil] = React.useState(0);
  const [pending, setPending] = React.useState(false);
  const busy = React.useRef(false);
  const wait = useSecondsUntil(lockedUntil);
  // When the wait is over, a message that says to wait is wrong.
  const [wasLocked, setWasLocked] = React.useState(false);
  if (wasLocked !== wait > 0) {
    setWasLocked(wait > 0);
    if (wasLocked) setErrors(undefined);
  }
  return {
    errors,
    wait,
    pending,
    ask: (question, wrong, next) => {
      if (busy.current || secondsUntil(lockedUntil) > 0) return;
      busy.current = true;
      setPending(true);
      void question().then((answer) => {
        busy.current = false;
        setPending(false);
        if (answer.kind === 'locked') setLockedUntil(answer.until);
        if (answer.kind === 'ok') next();
        else setErrors({ [name]: messageOf(answer, wrong) });
      });
    },
  };
}

function SubmitButton({ children, answered }: { children: string; answered: Answered }): React.ReactElement {
  const { wait } = answered;
  return (
    <Button type="submit" variant="primary" loading={answered.pending} disabled={wait > 0}>
      {wait > 0 ? `Wait ${clock(wait)}` : children}
    </Button>
  );
}

function MailStep({
  mail,
  onMail,
  onNext,
  onForgot,
}: {
  mail: string;
  onMail: (mail: string) => void;
  onNext: () => void;
  onForgot: () => void;
}): React.ReactElement {
  const first = useFocusFirst();
  const [passkey, setPasskey] = React.useState<'asking' | 'none' | null>(null);
  const askPasskey = (): void => {
    setPasskey('asking');
    void pause().then(() => setPasskey('none'));
  };
  return (
    <Form onFormSubmit={onNext}>
      <Stack gap="lg">
        <Field
          label="Email address"
          name="mail"
          orientation="vertical"
          validate={(value) =>
            looksLikeMail(String(value).trim())
              ? null
              : 'Enter your full email address, such as name@veldhaven.example.'
          }
        >
          <TextField
            ref={first}
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={mail}
            onValueChange={onMail}
          />
        </Field>
        <Button type="submit" variant="primary">
          Next
        </Button>
        <Stack gap="sm">
          <Stack direction="row" justify="center">
            <Text variant="caption" tone="secondary">
              or
            </Text>
          </Stack>
          <Stack gap={passkey === 'none' ? 'sm' : 'none'}>
            <Button icon={<KeyRound />} loading={passkey === 'asking'} onClick={askPasskey}>
              Use a passkey
            </Button>
            <output>
              {passkey === 'none' ? (
                <Text variant="caption" tone="secondary" render={<span />}>
                  <CircleAlert aria-hidden="true" /> This browser has no passkey for Veldhaven Ferries. Sign in with
                  your email address.
                </Text>
              ) : null}
            </output>
          </Stack>
        </Stack>
        <Button variant="ghost" onClick={onForgot}>
          Forgot your password?
        </Button>
      </Stack>
    </Form>
  );
}

function PasswordStep({
  mail,
  onNext,
  onBack,
  onForgot,
}: {
  mail: string;
  onNext: () => void;
  onBack: () => void;
  onForgot: () => void;
}): React.ReactElement {
  const first = useFocusFirst();
  const answered = useAnswer('password');
  const [password, setPassword] = React.useState('');
  const [capsLock, setCapsLock] = React.useState(false);
  const watchCapsLock = (event: React.KeyboardEvent): void => setCapsLock(event.getModifierState('CapsLock'));
  return (
    <Form
      errors={answered.errors}
      onFormSubmit={() =>
        answered.ask(() => checkPassword(mail, password), 'The email address or the password is not right.', onNext)
      }
    >
      {/* A password manager then knows whose password this is. */}
      <input type="text" name="username" autoComplete="username" value={mail} readOnly hidden />
      <Stack gap="lg">
        <Field
          label="Password"
          name="password"
          orientation="vertical"
          description={capsLock ? 'Caps lock is on.' : undefined}
          validate={(value) => (value ? null : 'Enter your password.')}
        >
          <TextField
            ref={first}
            type="password"
            autoComplete="current-password"
            value={password}
            onValueChange={setPassword}
            onKeyDown={watchCapsLock}
            onKeyUp={watchCapsLock}
          />
        </Field>
        <Checkbox name="stay" label="Stay signed in on this computer" />
        <SubmitButton answered={answered}>Sign in</SubmitButton>
        <Stack gap="xs">
          <Button variant="ghost" onClick={onForgot}>
            Forgot your password?
          </Button>
          <Button variant="ghost" onClick={onBack}>
            Use another address
          </Button>
        </Stack>
      </Stack>
    </Form>
  );
}

function CodeStep({
  mail,
  onNext,
  onBack,
}: {
  mail: string;
  onNext: () => void;
  onBack: () => void;
}): React.ReactElement {
  const first = useFocusFirst();
  const answered = useAnswer('code');
  const [code, setCode] = React.useState('');
  const [resendAt, setResendAt] = React.useState(() => Date.now() + 30_000);
  const [resending, setResending] = React.useState(false);
  const [news, setNews] = React.useState('');
  const wait = useSecondsUntil(resendAt);
  const check = (text: string): void =>
    answered.ask(
      () => checkCode(mail, text.replaceAll(/\D/g, '')),
      'This is not the code of our last message.',
      onNext,
    );
  const resend = async (): Promise<void> => {
    setResending(true);
    const answer = await sendCode(mail);
    setResending(false);
    setNews(
      answer.kind === 'ok'
        ? 'A new code is on its way. The old one does not work any more.'
        : 'You are offline, so there is no new code. Try again when the network is back.',
    );
    if (answer.kind === 'ok') setResendAt(Date.now() + 30_000);
  };
  return (
    <Form errors={answered.errors} onFormSubmit={() => check(code)}>
      <Stack gap="lg">
        <Field
          label="Code"
          name="code"
          orientation="vertical"
          description={`Six digits. It works for ${codeMinutes} minutes.`}
          validate={(value) =>
            String(value).replaceAll(/\D/g, '').length === 6 ? null : 'Enter the six digits of our message.'
          }
        >
          <TextField
            ref={first}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onValueChange={(text) => {
              setCode(text);
              // The last digit is as good as Enter. Also for a code that comes from the clipboard, with a space in it.
              if (text.replaceAll(/\D/g, '').length === 6) check(text);
            }}
          />
        </Field>
        <SubmitButton answered={answered}>Continue</SubmitButton>
        <Stack gap="xs">
          <Button variant="ghost" loading={resending} disabled={wait > 0} onClick={() => void resend()}>
            {wait > 0 ? `Send a new code in ${clock(wait)}` : 'Send a new code'}
          </Button>
          <Button variant="ghost" onClick={onBack}>
            Use another address
          </Button>
          <output>
            {news ? (
              <Text variant="caption" tone="secondary" render={<span />}>
                {news}
              </Text>
            ) : null}
          </output>
        </Stack>
      </Stack>
    </Form>
  );
}

function ForgotStep({
  mail,
  onMail,
  onNext,
  onBack,
}: {
  mail: string;
  onMail: (mail: string) => void;
  onNext: () => void;
  onBack: () => void;
}): React.ReactElement {
  const first = useFocusFirst();
  const answered = useAnswer('mail');
  return (
    <Form errors={answered.errors} onFormSubmit={() => answered.ask(sendResetLink, '', onNext)}>
      <Stack gap="lg">
        <Field
          label="Email address"
          name="mail"
          orientation="vertical"
          validate={(value) =>
            looksLikeMail(String(value).trim())
              ? null
              : 'Enter your full email address, such as name@veldhaven.example.'
          }
        >
          <TextField
            ref={first}
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={mail}
            onValueChange={onMail}
          />
        </Field>
        <SubmitButton answered={answered}>Send me a link</SubmitButton>
        <Button variant="ghost" onClick={onBack}>
          Back to sign in
        </Button>
      </Stack>
    </Form>
  );
}

export default function SignIn(): React.ReactElement {
  const { path } = useAddress();
  const [wanted] = useQueryState('step', 'mail');
  const [back] = useQueryState('return', '');
  // How far this person really is. A reload keeps that. A link to a later step starts at the beginning.
  const [{ typed, reached }, setProgress] = useKept('sign-in', atTheDoor);
  const setMail = (next: string): void => setProgress((before) => ({ ...before, typed: next }));
  const mail = typed.trim().toLowerCase();
  const step = reached.find((one) => one === wanted) ?? 'mail';
  React.useEffect(() => {
    if (step !== wanted) navigate(addressOf(path, { step: null }), { replace: true });
  }, [path, step, wanted]);

  const go = (next: Step): void => {
    // At once: the new address may not be read before this step is allowed.
    flushSync(() => setProgress((before) => ({ ...before, reached: [...new Set([...before.reached, next])] })));
    // Each step is a page for the button Back of the browser.
    navigate(addressOf(path, { step: next === 'mail' ? null : next }));
  };
  const startAgain = (): void => {
    setProgress((before) => ({ ...before, reached: atTheDoor.reached }));
    navigate(addressOf(path, { step: null }));
  };
  const enter = (): void => {
    // Before this page goes away, or the button Back would lead behind the door again.
    writeKept('sign-in', atTheDoor);
    setProgress(atTheDoor);
    goToApp(apps[back] ? back : 'departures');
  };

  const texts: Record<Step, { title: string; description: React.ReactNode }> = {
    mail: {
      title: 'Sign in',
      description: apps[back] ? `After that you go back to ${apps[back]}.` : 'Use your work email.',
    },
    password: { title: 'Enter your password', description: `For ${mail}` },
    code: { title: 'Check your phone', description: 'We sent a code to the number that ends in 47.' },
    forgot: { title: 'Choose a new password', description: 'We send you a link. It works for 20 minutes.' },
    sent: {
      title: 'Check your email',
      description: `If ${mail} has an account, a link is on its way. It can take a few minutes.`,
    },
  };

  return (
    <FocusShell
      {...texts[step]}
      brand={
        <Text variant="label" tone="secondary">
          <Waves aria-hidden="true" /> Veldhaven Ferries
        </Text>
      }
      legal={
        <Stack direction="row" gap="xs" justify="center" wrap>
          <ButtonLink href="#terms" variant="ghost" size="sm">
            Terms
          </ButtonLink>
          <ButtonLink href="#privacy" variant="ghost" size="sm">
            Privacy
          </ButtonLink>
        </Stack>
      }
    >
      {step === 'mail' ? (
        <MailStep mail={typed} onMail={setMail} onNext={() => go('password')} onForgot={() => go('forgot')} />
      ) : null}
      {step === 'password' ? (
        <PasswordStep mail={mail} onNext={() => go('code')} onBack={startAgain} onForgot={() => go('forgot')} />
      ) : null}
      {step === 'code' ? <CodeStep mail={mail} onNext={enter} onBack={startAgain} /> : null}
      {step === 'forgot' ? (
        <ForgotStep mail={typed} onMail={setMail} onNext={() => go('sent')} onBack={() => go('mail')} />
      ) : null}
      {step === 'sent' ? (
        <Stack gap="lg">
          <Button variant="primary" onClick={() => go('mail')}>
            Back to sign in
          </Button>
          <Button variant="ghost" onClick={() => go('forgot')}>
            Use another address
          </Button>
        </Stack>
      ) : null}
    </FocusShell>
  );
}
