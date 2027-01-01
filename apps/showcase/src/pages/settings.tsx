import {
  AppShell,
  Badge,
  Banner,
  Button,
  CheckboxGroup,
  Combobox,
  ConfirmDialog,
  EmptyState,
  Field,
  Form,
  FormSection,
  InfoTip,
  Item,
  ItemGroup,
  NumberField,
  RadioGroup,
  SegmentedControl,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Slider,
  Stack,
  Switch,
  Text,
  TextArea,
  TextField,
} from '@helico-tech/ui';
import { SortableList } from '@helico-tech/ui/tree';
import {
  Bell,
  Building2,
  Cable,
  Database,
  Laptop,
  LockKeyhole,
  MessageSquare,
  Palette,
  Receipt,
  Ship,
  Smartphone,
  Ticket,
  UserRound,
  UsersRound,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import { useKept } from '../data/kept';
import { pause } from '../data/pause';
import { plainWords } from '../data/plain-words';
import {
  type Panel,
  panels,
  type Section,
  type Session,
  sessions as initialSessions,
  type Setting,
  settingsList,
  type SettingValue,
} from '../data/preferences';
import { addressOf, navigate, useAddress, useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { Palette as Commands } from './parts/palette';
import { useSearchKey } from './parts/search-key';

type Values = Readonly<Record<string, SettingValue>>;

const icons: Readonly<Record<string, React.ReactNode>> = {
  profile: <UserRound />,
  appearance: <Palette />,
  notifications: <Bell />,
  security: <LockKeyhole />,
  company: <Building2 />,
  crossings: <Ship />,
  messages: <MessageSquare />,
  tickets: <Ticket />,
  access: <UsersRound />,
  connections: <Cable />,
  invoices: <Receipt />,
  data: <Database />,
};
const deviceIcons: Record<Session['kind'], React.ReactNode> = {
  computer: <Laptop />,
  phone: <Smartphone />,
  ship: <Ship />,
};

const defaults: Values = Object.fromEntries(settingsList.map(({ id, value }) => [id, value]));
const isSame = (a: SettingValue | undefined, b: SettingValue | undefined): boolean =>
  JSON.stringify(a) === JSON.stringify(b);
const count = (number: number, one: string, more: string): string => `${number} ${number === 1 ? one : more}`;

function mistakeIn(setting: Setting, value: unknown): string | null {
  if (setting.kind !== 'text') return null;
  const text = String(value).trim();
  if (text === '') return setting.required ? `${setting.label} cannot be empty.` : null;
  if (setting.shape && !setting.shape[0].test(text)) return setting.shape[1];
  return null;
}

/* ---- One setting ---- */

interface ControlProps {
  setting: Setting;
  value: SettingValue;
  /** For each step of a drag and each letter. */
  onChange: (value: SettingValue) => void;
  /** When people are done with it, for the controls that change many times. */
  onDone: () => void;
}

/** `value` always has the type that belongs to the kind: both come from the same entry of the data. */
function Control({ setting, value, onChange, onDone }: ControlProps): React.ReactElement {
  switch (setting.kind) {
    case 'switch':
      return <Switch checked={value as boolean} onCheckedChange={onChange} />;
    case 'select':
      return <Select items={setting.options} value={value as string} onValueChange={onChange} />;
    case 'search':
      return (
        <Combobox
          items={setting.options}
          value={value as string}
          // Empty is no answer here: then the old one stays.
          onValueChange={(next) => next !== null && onChange(next)}
        />
      );
    case 'segments':
      return <SegmentedControl items={setting.options} value={value as string} onValueChange={onChange} />;
    case 'cards':
      return <RadioGroup appearance="card" items={setting.options} value={value as string} onValueChange={onChange} />;
    case 'checks':
      return <CheckboxGroup items={setting.options} value={value as readonly string[]} onValueChange={onChange} />;
    case 'number': {
      const { min, max, step, unit } = setting;
      return (
        <NumberField
          {...{ min, max, step, unit }}
          value={value as number}
          onValueChange={(next) => next !== null && onChange(next)}
          onValueCommitted={onDone}
        />
      );
    }
    case 'slider': {
      const { min, max, step, unit } = setting;
      return (
        <Slider
          {...{ min, max, step, unit }}
          showValue
          value={value as number}
          onValueChange={onChange}
          onValueCommitted={onDone}
        />
      );
    }
    case 'order':
      return (
        <SortableList
          items={value as readonly string[]}
          getKey={String}
          getName={String}
          renderItem={(name) => name}
          onReorder={onChange}
        />
      );
    case 'area':
      return (
        <TextArea minRows={2} maxLength={setting.max} showCount value={value as string} onValueChange={onChange} />
      );
    case 'text':
      return (
        <TextField
          type={setting.type}
          autoComplete={setting.autoComplete ?? 'off'}
          value={value as string}
          onValueChange={onChange}
        />
      );
    // no default
  }
}

const firstControl = 'button, input:not([aria-hidden]), [tabindex="0"]';

function Row({
  setting,
  values,
  failure,
  saving,
  onRetry,
  ...control
}: Omit<ControlProps, 'value'> & {
  values: Values;
  failure?: string;
  saving?: boolean;
  onRetry?: () => Promise<boolean>;
}): React.ReactElement {
  const row = React.useRef<HTMLDivElement>(null);
  const retry = async (): Promise<void> => {
    const isSaved = await onRetry?.();
    // The button goes away, so people go on at the setting itself.
    if (isSaved && row.current?.contains(document.activeElement)) {
      row.current.querySelector<HTMLElement>(firstControl)?.focus();
    }
  };
  const waits = setting.needs !== undefined && values[setting.needs] !== true;
  return (
    <Field
      ref={row}
      label={setting.label}
      name={setting.id}
      // A list is high, and its words stand above it.
      {...(setting.kind === 'order' ? { orientation: 'vertical' } : {})}
      required={setting.kind === 'text' && setting.required}
      disabled={setting.locked !== undefined || waits}
      description={
        setting.tip ? (
          <Stack direction="row" gap="xs" align="center">
            <span>{setting.locked || setting.description}</span>
            <InfoTip label={setting.label}>{setting.tip}</InfoTip>
          </Stack>
        ) : (
          setting.locked || setting.description
        )
      }
      validate={(value) => mistakeIn(setting, value)}
      error={
        failure ? (
          <Stack direction="row" gap="sm" align="center" wrap>
            <span>Not saved. {failure}</span>
            <Button size="sm" loading={saving} onClick={() => void retry()}>
              Try again
            </Button>
          </Stack>
        ) : undefined
      }
    >
      <Control setting={setting} value={values[setting.id]!} {...control} />
    </Field>
  );
}

/* ---- Settings that wait for a button ---- */

function SavedSection({
  section,
  title,
  saved,
  draft,
  onDraft,
  onSave,
}: {
  section: Section;
  title: string;
  saved: Values;
  draft: Values | undefined;
  onDraft: (draft: Values | undefined) => void;
  onSave: (values: Values) => void;
}): React.ReactElement {
  const [errors, setErrors] = React.useState<Record<string, string>>();
  const [state, setState] = React.useState<'idle' | 'saved' | 'saving'>('idle');
  const values = { ...saved, ...draft };
  const changed = section.settings.filter(({ id }) => !isSame(values[id], saved[id]));

  const save = async (): Promise<void> => {
    if (state === 'saving' || changed.length === 0) return;
    setState('saving');
    await pause();
    const refused = changed.flatMap((setting): [string, string][] => {
      const message = setting.kind === 'text' ? setting.refused?.(String(values[setting.id])) : null;
      return message ? [[setting.id, message]] : [];
    });
    if (refused.length > 0) {
      setErrors(Object.fromEntries(refused));
      setState('idle');
      return;
    }
    onSave(Object.fromEntries(changed.map(({ id }) => [id, values[id]!])));
    setState('saved');
  };

  let status = '';
  if (state === 'saved' && changed.length === 0) status = 'Saved.';
  else if (changed.length > 0) status = `${count(changed.length, 'change', 'changes')} not saved.`;

  return (
    <Form errors={errors} onFormSubmit={() => void save()}>
      <FormSection
        title={title}
        description={section.description}
        layout={section.layout}
        footer={
          <>
            <Text variant="caption" tone="secondary" render={<output />}>
              {status}
            </Text>
            <Stack direction="row" gap="sm">
              <Button
                disabled={changed.length === 0 || state === 'saving'}
                onClick={() => {
                  setErrors(undefined);
                  onDraft(undefined);
                }}
              >
                Undo changes
              </Button>
              <Button type="submit" variant="primary" loading={state === 'saving'} disabled={changed.length === 0}>
                Save
              </Button>
            </Stack>
          </>
        }
      >
        {section.settings.map((setting) => (
          <Row
            key={setting.id}
            setting={setting}
            values={values}
            onChange={(value) => onDraft({ ...draft, [setting.id]: value })}
            onDone={() => undefined}
          />
        ))}
      </FormSection>
    </Form>
  );
}

/* ---- What is more than a setting ---- */

function Sessions(): React.ReactElement {
  const [sessions, setSessions] = useKept('sessions', initialSessions);
  const [ending, setEnding] = React.useState<string>();
  const [asking, setAsking] = React.useState(false);
  const buttons = React.useRef(new Map<string, HTMLElement>());
  const end = async (id: string): Promise<void> => {
    setEnding(id);
    await pause();
    const ids = sessions.map((one) => one.id);
    const next = ids[ids.indexOf(id) + 1] ?? 'others';
    // The button goes away with its row, and the keyboard would start at the top of the page again.
    if (document.activeElement === buttons.current.get(id)) buttons.current.get(next)?.focus();
    setEnding(undefined);
    setSessions((before) => before.filter((one) => one.id !== id));
  };
  const buttonRef =
    (id: string) =>
    (button: HTMLElement | null): void => {
      if (button) buttons.current.set(id, button);
      else buttons.current.delete(id);
    };
  return (
    <Stack gap="md">
      <ItemGroup title="Where you are signed in" variant="outline" size="lg">
        {sessions.map(({ id, device, place, when, kind }) => (
          <Item
            key={id}
            media={deviceIcons[kind]}
            title={device}
            description={`${place}. ${when}.`}
            meta={id === 'this' ? <Badge appearance="outline">This one</Badge> : undefined}
            actions={
              id === 'this' ? undefined : (
                <Button
                  ref={buttonRef(id)}
                  size="sm"
                  loading={ending === id}
                  aria-label={`Sign out ${device}`}
                  onClick={() => void end(id)}
                >
                  Sign out
                </Button>
              )
            }
          />
        ))}
      </ItemGroup>
      <Stack direction="row" justify="end">
        <Button ref={buttonRef('others')} disabled={sessions.length === 1} onClick={() => setAsking(true)}>
          Sign out everywhere else
        </Button>
      </Stack>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Sign out everywhere else?"
        description="Also on the bridge of Zilvermeeuw. The crew there must sign in again before the next crossing."
        confirmText="Sign out"
        onConfirm={async () => {
          await pause();
          setSessions(sessions.slice(0, 1));
        }}
      />
    </Stack>
  );
}

function DangerZone(): React.ReactElement {
  const [asking, setAsking] = React.useState<'archive' | 'close' | null>(null);
  const [archive, setArchive] = useKept<'empty' | 'full'>('archive', 'full');
  const [closes, setCloses] = useKept('closes', false);
  const busy = React.useRef(true);
  const change =
    (kind: 'archive' | 'close') =>
    (open: boolean): void =>
      setAsking(open ? kind : null);
  return (
    <>
      {closes ? (
        <Banner
          tone="warning"
          title="This account goes away"
          actions={<Button onClick={() => setCloses(false)}>Keep the account</Button>}
        >
          Closes on Monday 25 January. Until then you can change your mind.
        </Banner>
      ) : null}
      <FormSection title="What you cannot undo">
        <Stack direction="row" justify="between" align="center" gap="lg" wrap>
          <Stack gap="none">
            <Text>Archive of 2019 to 2023</Text>
            <Text variant="caption" tone="secondary">
              {archive === 'full' ? '1,204 crossings, 41 GB.' : 'The archive is empty.'}
            </Text>
          </Stack>
          <Button tone="danger" disabled={archive === 'empty'} onClick={() => setAsking('archive')}>
            Empty the archive…
          </Button>
        </Stack>
        <Stack direction="row" justify="between" align="center" gap="lg" wrap>
          <Stack gap="none">
            <Text>Account of Veldhaven Ferries</Text>
            <Text variant="caption" tone="secondary">
              In use since 2 May 2019.
            </Text>
          </Stack>
          <Button tone="danger" disabled={closes} onClick={() => setAsking('close')}>
            Close the account…
          </Button>
        </Stack>
      </FormSection>
      <ConfirmDialog
        open={asking === 'archive'}
        onOpenChange={change('archive')}
        tone="danger"
        title="Empty the archive of 2019 to 2023?"
        description="1,204 crossings with their logs are gone for ever. Sales stay, because the law says so."
        confirmText="Empty the archive"
        onConfirm={async () => {
          await pause();
          // The first time the server is still reading it.
          if (busy.current) {
            busy.current = false;
            throw new Error('Tomasz Wilk is making an export of it. Try again when that is ready.');
          }
          setArchive('empty');
        }}
      />
      <ConfirmDialog
        open={asking === 'close'}
        onOpenChange={change('close')}
        tone="danger"
        title="Close the account of Veldhaven Ferries?"
        description="In 30 days all ships, tickets and timetables are deleted, and 214 people cannot sign in any more."
        confirmText="Close the account"
        requireTyping="Veldhaven Ferries"
        onConfirm={async () => {
          await pause();
          setCloses(true);
        }}
      />
    </>
  );
}

const extras: Readonly<Record<string, () => React.ReactElement>> = { data: DangerZone, security: Sessions };

/* ---- The page ---- */

/** These change the page itself. The address of the showcase already keeps them. */
const inAddress = new Set(['accent', 'density', 'scheme', 'transparency']);

interface Found {
  panel: Panel;
  sections: Section[];
  extra: boolean;
  /** What fits. There can be more in `sections`. */
  count: number;
}

function search(words: string): Found[] {
  const has = (...texts: (string | undefined)[]): boolean => plainWords(texts.join(' ')).includes(words);
  return panels
    .map((panel) => {
      const whole = has(panel.title);
      const extra = extras[panel.id] !== undefined && (whole || has(panel.words));
      let fits = extra ? 1 : 0;
      const sections = panel.sections.flatMap((section): Section[] => {
        if (whole || has(section.title)) {
          fits += section.settings.length;
          return [section];
        }
        const settings = section.settings.filter(({ label, description, words: more, ...rest }) =>
          has(label, description, more, rest.locked),
        );
        fits += settings.length;
        if (settings.length === 0) return [];
        // A button saves the whole section, so all of it must be in view.
        return [section.saves ? section : { ...section, settings }];
      });
      return { panel, sections, extra, count: fits };
    })
    .filter((one) => one.count > 0);
}

export default function Settings(): React.ReactElement {
  const { settings: screen } = useShowcase();
  const { path } = useAddress();
  const [panelId] = useQueryState('panel', 'profile');
  const [query, setQuery] = useQueryState('q', '');
  const [changedValues, setValues] = useKept('settings', defaults);
  const [drafts, setDrafts] = useKept<Readonly<Record<string, Values | undefined>>>('drafts', {});
  const [saving, setSaving] = React.useState<readonly string[]>([]);
  const [failures, setFailures] = useKept<Readonly<Record<string, string>>>('failures', {});
  const [tried, setTried] = useKept<readonly string[]>('tried', []);
  const [searching, setSearching] = React.useState(false);
  const searchRef = React.useRef<HTMLInputElement>(null);
  useSearchKey(searchRef);

  const values: Values = {
    ...changedValues,
    scheme: screen.scheme,
    accent: screen.accent,
    density: screen.density ?? 'regular',
    transparency: screen.transparency === 'reduced',
  };
  const hasDraft = (section: Section): boolean =>
    section.settings.some(({ id }) => {
      const draft = drafts[section.id]?.[id];
      return draft !== undefined && !isSame(draft, values[id]);
    });
  const anyDraft = panels.some(({ sections }) => sections.some(hasDraft));
  React.useEffect(() => {
    if (!anyDraft) return;
    const ask = (event: BeforeUnloadEvent): void => event.preventDefault();
    addEventListener('beforeunload', ask);
    return () => removeEventListener('beforeunload', ask);
  }, [anyDraft]);

  /** Whether the server took it. */
  const send = async (setting: Setting): Promise<boolean> => {
    setSaving((before) => [...before, setting.id]);
    await pause();
    const fails = setting.fails !== undefined && !tried.includes(setting.id);
    setSaving((before) => before.toSpliced(before.indexOf(setting.id), 1));
    if (fails) setTried((before) => [...before, setting.id]);
    setFailures(({ [setting.id]: _old, ...others }) => (fails ? { ...others, [setting.id]: setting.fails! } : others));
    return !fails;
  };
  const change = (setting: Setting, value: SettingValue): void => {
    if (inAddress.has(setting.id)) {
      let text = value === setting.value ? null : String(value);
      if (setting.id === 'transparency') text = value ? 'reduced' : null;
      navigate(addressOf(path, { [setting.id]: text }), { replace: true });
    } else setValues((before) => ({ ...before, [setting.id]: value }));
    // A slider and a number say themselves when people are done.
    if (setting.kind !== 'slider' && setting.kind !== 'number') void send(setting);
  };

  const words = plainWords(query);
  const panel = panels.find(({ id }) => id === panelId) ?? panels[0]!;
  const found = words ? search(words) : [{ panel, sections: [...panel.sections], extra: true, count: 0 }];
  const foundCount = found.reduce((sum, one) => sum + one.count, 0);
  // A page for the button Back of the browser.
  const open = (id: string): void => navigate(addressOf(path, { panel: id === 'profile' ? null : id, q: null }));

  const failed = Object.keys(failures).length;
  let status = 'All changes are saved';
  if (words) status = count(foundCount, 'result', 'results');
  else if (saving.length > 0) status = 'Saving…';
  else if (failed > 0) status = `${count(failed, 'change is', 'changes are')} not saved`;
  else if (anyDraft) status = 'Some changes are not saved';

  const badgeOf = ({ sections }: Panel): { badge?: string; tone?: 'danger' | 'warning' } => {
    if (sections.some(({ settings }) => settings.some(({ id }) => id in failures)))
      return { badge: 'Failed', tone: 'danger' };
    return sections.some(hasDraft) ? { badge: 'Not saved', tone: 'warning' } : {};
  };

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title={words ? 'Search' : panel.title}
      subtitle={<output dir="auto">{status}</output>}
      breadcrumbs={[
        { label: 'Settings', href: '#profile', onClick: (event) => (event.preventDefault(), open('profile')) },
        { label: words ? 'Search' : panel.title },
      ]}
      search={
        <TextField
          ref={searchRef}
          type="search"
          aria-label="Search settings"
          aria-keyshortcuts="/"
          placeholder="Search settings"
          value={query}
          onValueChange={setQuery}
        />
      }
      account={<AccountMenu app="settings" onCommands={() => setSearching(true)} />}
      sidebar={
        <Sidebar label="Settings">
          {(['You', 'Company'] as const).map((group) => (
            <SidebarSection key={group} title={group}>
              {panels
                .filter((one) => one.group === group)
                .map((one) => (
                  <SidebarItem
                    key={one.id}
                    icon={icons[one.id]}
                    selected={!words && one === panel}
                    {...badgeOf(one)}
                    onClick={() => open(one.id)}
                  >
                    {one.title}
                  </SidebarItem>
                ))}
            </SidebarSection>
          ))}
        </Sidebar>
      }
      content="page"
      windowState={screen.window}
    >
      <Stack gap="xl">
        {found.length === 0 ? (
          <EmptyState
            kind="no-results"
            title={`No setting with “${query.trim()}”`}
            actions={<Button onClick={() => setQuery('')}>Clear the search</Button>}
          >
            Try another word, such as “sound”, “refund” or “dark”.
          </EmptyState>
        ) : null}
        {found.map(({ panel: one, sections, extra }) => {
          const Extra = extra ? extras[one.id] : undefined;
          return (
            <React.Fragment key={one.id}>
              {sections.map((section) => {
                const title = words ? `${one.title}: ${section.title}` : section.title;
                if (section.saves) {
                  return (
                    <SavedSection
                      key={section.id}
                      section={section}
                      title={title}
                      saved={values}
                      draft={drafts[section.id]}
                      onDraft={(draft) => setDrafts({ ...drafts, [section.id]: draft })}
                      onSave={(next) => {
                        setValues((before) => ({ ...before, ...next }));
                        setDrafts((before) => ({ ...before, [section.id]: undefined }));
                      }}
                    />
                  );
                }
                return (
                  <FormSection key={section.id} title={title} description={section.description}>
                    {section.settings.map((setting) => (
                      <Row
                        key={setting.id}
                        setting={setting}
                        values={values}
                        failure={failures[setting.id]}
                        saving={saving.includes(setting.id)}
                        onRetry={() => send(setting)}
                        onChange={(value) => change(setting, value)}
                        onDone={() => void send(setting)}
                      />
                    ))}
                  </FormSection>
                );
              })}
              {Extra ? <Extra /> : null}
            </React.Fragment>
          );
        })}
      </Stack>
      <Commands
        app="settings"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'Settings',
            options: panels.map(({ id, title, group, words: more, sections }) => ({
              id: `panel-${id}`,
              label: title,
              description: group === 'You' ? 'For you' : 'For the company',
              keywords: [more ?? '', ...sections.map((section) => section.title)],
              icon: icons[id],
              onSelect: () => open(id),
            })),
          },
        ]}
      />
    </AppShell>
  );
}
