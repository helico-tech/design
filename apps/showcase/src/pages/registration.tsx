import {
  Autocomplete,
  Banner,
  Button,
  ButtonLink,
  Card,
  Container,
  DescriptionList,
  ErrorSummary,
  Field,
  FieldArray,
  Form,
  FormSection,
  Grid,
  Heading,
  OtpField,
  RadioGroup,
  Select,
  ShowMore,
  SiteShell,
  Stack,
  Steps,
  TagInput,
  Text,
  TextArea,
  TextField,
} from '@helico-tech/ui';
import * as React from 'react';
import { wholeEuros } from '../data/formats';
import { useKept } from '../data/kept';
import {
  cities,
  countries,
  diets,
  forum,
  newAttendee,
  newRegistration,
  type RegistrationDraft,
  type RegistrationStep,
  registrationSteps,
  tickets,
  workshopDays,
  workshopSlots,
} from '../data/registration';
import { addressOf, navigate, useAddress, useQueryState } from '../settings';

type AnswersStep = Exclude<RegistrationStep, 'review'>;
type SetDraft = (patch: Partial<RegistrationDraft>) => void;
type TextKey = 'contact' | 'email' | 'phone' | 'billingName' | 'street' | 'city' | 'postcode';

const euros = new Intl.NumberFormat('en-IE', wholeEuros);
const emailError = (value: unknown): string | null =>
  typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Enter a full email address.';
const needed = (message: string) => (value: unknown) => (typeof value === 'string' && value.trim() ? null : message);

function complete(step: RegistrationStep, draft: RegistrationDraft): boolean {
  switch (step) {
    case 'contact':
      return Boolean(draft.contact.trim() && !emailError(draft.email));
    case 'people':
      return draft.people.every(({ name }) => name.trim());
    case 'tickets':
      return tickets.some(({ value }) => value === draft.ticket);
    case 'workshop':
      return (
        draft.ticket !== 'workshop' ||
        workshopSlots(draft.day).some(({ value, disabled }) => value === draft.slot && !disabled)
      );
    case 'billing':
      return Boolean(
        draft.country && [draft.billingName, draft.street, draft.city, draft.postcode].every((value) => value.trim()),
      );
    default:
      return true;
  }
}

function StepFields({
  step,
  draft,
  change,
}: {
  step: AnswersStep;
  draft: RegistrationDraft;
  change: SetDraft;
}): React.ReactElement {
  function text(name: TextKey, label: string, autoComplete: string, inputMode?: 'email' | 'tel'): React.ReactElement {
    const required = name !== 'phone';
    return (
      <Field
        label={label}
        name={name}
        required={required}
        validate={name === 'email' ? emailError : required ? needed(`Enter ${label.toLowerCase()}.`) : undefined}
      >
        <TextField
          autoComplete={autoComplete}
          inputMode={inputMode}
          value={draft[name]}
          onValueChange={(value) => change({ [name]: value })}
        />
      </Field>
    );
  }
  switch (step) {
    case 'contact':
      return (
        <FormSection title="Booking contact" description="We’ll send the confirmation and any changes to this person.">
          {text('contact', 'Contact name', 'name')}
          {text('email', 'Email address', 'email', 'email')}
          {text('phone', 'Phone (optional)', 'tel', 'tel')}
        </FormSection>
      );
    case 'people':
      return (
        <FormSection
          title="Names for badges"
          description={`You can register up to ${forum.maxPeople} people. Include yourself only if you’re attending.`}
        >
          <FieldArray
            label="Attendees"
            items={draft.people}
            min={1}
            max={forum.maxPeople}
            getName={(_, index) => `Attendee ${index + 1}`}
            onAdd={() => change({ people: [...draft.people, newAttendee()] })}
            onRemove={(id) => change({ people: draft.people.filter((person) => person.id !== id) })}
            renderItem={({ id, name }, index) => (
              <Field
                label={`Badge name ${index + 1}`}
                name={`attendee-${id}`}
                required
                validate={needed('Enter a name for the badge.')}
              >
                <TextField
                  value={name}
                  onValueChange={(value) =>
                    change({ people: draft.people.map((person) => (person.id === id ? { id, name: value } : person)) })
                  }
                />
              </Field>
            )}
          />
        </FormSection>
      );
    case 'tickets':
      return (
        <FormSection title="Passes" description="Everyone in this booking gets the same pass.">
          <Field label="Pass type" name="ticket" required>
            <RadioGroup
              items={tickets.map(({ value, label, price, description }) => ({
                value,
                label: `${label} — ${euros.format(price)} per person`,
                description,
              }))}
              value={draft.ticket}
              onValueChange={(ticket) => change({ ticket })}
            />
          </Field>
        </FormSection>
      );
    case 'workshop':
      return draft.ticket === 'workshop' ? (
        <FormSection
          title="One session for the group"
          description="All attendees will take the same session. Sold-out sessions are marked and cannot be booked."
        >
          <Field label="Workshop day" name="day" required>
            <Select
              items={workshopDays}
              placeholder="Choose a day"
              value={draft.day || null}
              onValueChange={(day) => change({ day, slot: '' })}
            />
          </Field>
          {draft.day ? (
            <Field label="Workshop session" name="slot" required>
              <Select
                items={workshopSlots(draft.day)}
                placeholder="Choose a session"
                value={draft.slot || null}
                onValueChange={(slot) => change({ slot })}
              />
            </Field>
          ) : null}
        </FormSection>
      ) : (
        <Banner title="No workshop with this pass">
          You can go back to Tickets to add a workshop, or continue with forum admission only.
        </Banner>
      );
    case 'access':
      return (
        <FormSection
          title="Help us get ready"
          description="Both answers are optional. The event team uses them to plan food and access."
        >
          <Field
            label="Dietary requirements"
            name="diets"
            description="Choose a suggestion or type a requirement and press Enter."
          >
            <TagInput items={diets} value={draft.diets} onValueChange={(value) => change({ diets: value })} />
          </Field>
          <Field
            label="Notes for the event team"
            name="access"
            description="For example, tell us who needs which meal, a step-free seat or a hearing loop."
          >
            <TextArea value={draft.access} onValueChange={(access) => change({ access })} />
          </Field>
        </FormSection>
      );
    case 'billing':
      return (
        <FormSection
          title="Billing details"
          description="Enter the name and address of the person or organisation paying for the group."
        >
          {text('billingName', 'Billing name', 'section-billing organization')}
          {text('street', 'Street address', 'section-billing address-line1')}
          <Field label="City" name="city" required validate={needed('Enter a city.')}>
            <Autocomplete
              items={cities}
              autoComplete="section-billing address-level2"
              value={draft.city}
              onValueChange={(city) => change({ city })}
            />
          </Field>
          {text('postcode', 'Postal code', 'section-billing postal-code')}
          <Field label="Country" name="country" required>
            <Select
              items={countries}
              placeholder="Choose a country"
              value={draft.country || null}
              onValueChange={(country) => change({ country })}
            />
          </Field>
        </FormSection>
      );
  }
}

function Review({
  draft,
  onEdit,
}: {
  draft: RegistrationDraft;
  onEdit: (step: AnswersStep) => void;
}): React.ReactElement {
  const slot = workshopSlots(draft.day).find(({ value }) => value === draft.slot)?.label;
  const day = workshopDays.find(({ value }) => value === draft.day)?.label;
  const change = (step: AnswersStep, label: string) => (
    <Button size="sm" onClick={() => onEdit(step)} aria-label={`Change ${label}`}>
      Change
    </Button>
  );
  return (
    <Card title="Your answers">
      <DescriptionList
        layout="stacked"
        items={[
          {
            label: 'Contact',
            value: [draft.contact, draft.email, draft.phone].filter(Boolean).join(' · '),
            action: change('contact', 'contact'),
          },
          {
            label: 'Attendees',
            value: (
              <ShowMore count={3}>
                {draft.people.map(({ id, name }) => (
                  <Text key={id}>{name}</Text>
                ))}
              </ShowMore>
            ),
            action: change('people', 'attendees'),
          },
          {
            label: 'Tickets',
            value: tickets.find(({ value }) => value === draft.ticket)?.label,
            action: change('tickets', 'tickets'),
          },
          {
            label: 'Workshop',
            value: draft.ticket === 'workshop' ? `${day}, ${slot}` : 'None',
            action: change('workshop', 'workshop'),
          },
          {
            label: 'Food and access',
            value: [...draft.diets, draft.access.trim()].filter(Boolean).join(' · ') || 'No requirements given',
            action: change('access', 'food and access'),
          },
          {
            label: 'Billing address',
            value: [draft.billingName, draft.street, draft.city, draft.postcode, draft.country].join(' · '),
            action: change('billing', 'billing address'),
          },
        ]}
      />
    </Card>
  );
}

export default function Registration(): React.ReactElement {
  const { path } = useAddress();
  const [wanted] = useQueryState('step', 'contact');
  const [edit] = useQueryState('edit', '');
  const [draft, setDraft] = useKept('forum-registration', newRegistration);
  const change: SetDraft = (patch) => setDraft((before) => ({ ...before, ...patch }));
  const requested = Math.max(
    0,
    registrationSteps.findIndex(({ id }) => id === wanted),
  );
  const unfinished = registrationSteps.findIndex(({ id }, index) => index < requested && !complete(id, draft));
  const index = unfinished < 0 ? requested : unfinished;
  const step = registrationSteps[index] ?? registrationSteps[0];
  const previous = registrationSteps[index - 1];
  const next = registrationSteps[index + 1];
  const editing = edit === 'review' && step.id !== 'review';
  const [code, setCode] = React.useState('');
  const titleRef = React.useRef<HTMLHeadingElement>(null);

  const title = draft.confirmed ? 'Registration complete' : step.title;
  React.useEffect(() => {
    document.title = `${title} - ${forum.name}`;
  }, [title]);
  // To the title of the next step, but not when people only just arrive.
  const seenTitle = React.useRef(title);
  React.useLayoutEffect(() => {
    if (seenTitle.current === title) return;
    seenTitle.current = title;
    if (window.self === window.top) titleRef.current?.focus();
  }, [title]);
  React.useEffect(() => {
    if (!draft.confirmed && step.id !== wanted) {
      navigate(addressOf(path, { step: step.id === 'contact' ? null : step.id, edit: editing ? 'review' : null }), {
        replace: true,
      });
    }
  }, [draft.confirmed, editing, path, step.id, wanted]);

  const go = (id: RegistrationStep, fromReview = false): void => {
    navigate(addressOf(path, { step: id === 'contact' ? null : id, edit: fromReview ? 'review' : null }));
  };
  const ticket = tickets.find(({ value }) => value === draft.ticket);
  const total = ticket ? euros.format(ticket.price * draft.people.length) : 'Not set yet';

  return (
    <SiteShell
      brand={{ name: forum.name }}
      actions={
        draft.confirmed ? undefined : (
          <ButtonLink href="#booking-summary" variant="ghost">
            Booking summary
          </ButtonLink>
        )
      }
      note="Showcase only. Use example details; no real bookings or payments are taken."
    >
      <Container width="page">
        <Stack gap="xl">
          <Stack gap="xs">
            <Text tone="secondary">
              {forum.when} · {forum.where}
            </Text>
            <Heading level={1} tabIndex={-1} ref={titleRef}>
              {title}
            </Heading>
          </Stack>
          {draft.confirmed ? (
            <Card title={`Booking ${forum.reference}`}>
              <Stack>
                <Text>
                  {draft.people.length === 1 ? 'One place' : `${draft.people.length} places`} reserved for {forum.name}.
                </Text>
                <Text>This was a demo: no email was sent and no payment was taken.</Text>
                <Stack direction="row" wrap>
                  <Button
                    onClick={() => {
                      setDraft(newRegistration);
                      setCode('');
                      go('contact');
                    }}
                  >
                    Start another registration
                  </Button>
                </Stack>
              </Stack>
            </Card>
          ) : (
            <>
              <Steps
                current={step.id}
                steps={registrationSteps.map(({ id, label }, position) => ({ id, label, complete: position < index }))}
              />
              <Grid columns={2} minWidth="lg" align="start" gap="xl">
                <Form
                  key={`${step.id}:${editing}`}
                  onFormSubmit={() => {
                    if (step.id === 'review') change({ confirmed: true });
                    else if (editing) go('review');
                    else if (next) go(next.id);
                  }}
                >
                  <Stack gap="lg">
                    <ErrorSummary title="Check the answers below" />
                    {step.id === 'review' ? (
                      <>
                        <Review draft={draft} onEdit={(id) => go(id, true)} />
                        <FormSection
                          title="Confirm and pay"
                          description="This is a demo checkout; do not enter any payment details."
                        >
                          <Field
                            label="Confirmation code"
                            name="code"
                            required
                            description={`Use the demo code ${forum.demoCode}.`}
                            validate={() =>
                              code === forum.demoCode ? null : 'Enter the six-digit demo code shown below.'
                            }
                          >
                            <OtpField groups={[3, 3]} value={code} onValueChange={setCode} />
                          </Field>
                        </FormSection>
                      </>
                    ) : (
                      <StepFields step={step.id} draft={draft} change={change} />
                    )}
                    <Stack direction="row" gap="sm" wrap>
                      {previous && !editing ? <Button onClick={() => go(previous.id)}>Back</Button> : null}
                      <Button type="submit" variant="primary">
                        {step.id === 'review'
                          ? `Confirm and pay ${total}`
                          : editing
                            ? 'Save and return to review'
                            : 'Continue'}
                      </Button>
                    </Stack>
                  </Stack>
                </Form>
                <Card title="Booking summary" id="booking-summary" tabIndex={-1} variant="sunken">
                  <DescriptionList
                    items={[
                      { label: 'Event', value: forum.name },
                      { label: 'Attendees', value: draft.people.length },
                      { label: 'Price per person', value: ticket ? euros.format(ticket.price) : 'Choose a pass' },
                      { label: 'Total', value: total },
                    ]}
                  />
                </Card>
              </Grid>
            </>
          )}
        </Stack>
      </Container>
    </SiteShell>
  );
}
