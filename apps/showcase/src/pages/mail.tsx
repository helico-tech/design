import {
  AppShell,
  Avatar,
  Badge,
  Button,
  Container,
  EmptyState,
  hasId,
  Heading,
  type IdSet,
  nothing,
  only,
  Prose,
  RelativeTime,
  Stack,
  StatusBar,
  StatusBarItem,
  Text,
  TextField,
  Toolbar,
  ToolbarButton,
  VisuallyHidden,
} from '@helico-tech/ui';
import { List, type ListItemContent } from '@helico-tech/ui/list';
import { SplitView } from '@helico-tech/ui/split-view';
import { Tree, type TreeItemContent } from '@helico-tech/ui/tree';
import {
  Archive,
  Flag,
  Folder,
  Inbox,
  Mail as Letter,
  MailCheck,
  MailOpen,
  Mails,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Undo2,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import { useKept } from '../data/kept';
import { fixedBoxes, folders, mailNow, type Mailbox, makeMail, type Message, newMail, restOf } from '../data/mail';
import { allBoxes, moveBox } from '../data/mailboxes';
import { pause } from '../data/pause';
import { plainWords } from '../data/plain-words';
import { addressOf, navigate, useAddress, useQueryState, useShowcase } from '../settings';
import { AccountMenu } from './parts/account';
import { Palette } from './parts/palette';
import { useSearchKey } from './parts/search-key';
import { useChanges } from './parts/use-changes';

const icons: Readonly<Record<string, React.ReactNode>> = {
  inbox: <Inbox />,
  flagged: <Flag />,
  archive: <Archive />,
  junk: <ShieldAlert />,
  bin: <Trash2 />,
  all: <Mails />,
};
const keyOf = ({ id }: Mailbox | Message): string => id;
const nameOf = ({ name }: Mailbox): string => name;
const childrenOf = ({ children }: Mailbox): readonly Mailbox[] | null => children ?? null;

/** What can be different from the data. The mailboxes are one thing in it, so that one Undo is about both. */
interface Change extends Pick<Message, 'box' | 'flagged' | 'unread'> {
  folders: readonly Mailbox[];
}
const allFolders = 'folders';

/** So long after the last key the message opens. Then the arrow keys do not open each one on the way. */
const restBeforeOpen = 250;

const thisDay = new Date(mailNow).toISOString().slice(0, 10);
/** The time today, the day this year, and the year for what is older. */
function When({ time, long = false }: { time: number; long?: boolean }): React.ReactElement {
  const day = new Date(time).toISOString().slice(0, 10);
  let format: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  if (long) format = { dateStyle: 'full', timeStyle: 'short' };
  else if (day === thisDay) format = { timeStyle: 'short' };
  else if (day.startsWith(thisDay.slice(0, 4))) format = { day: 'numeric', month: 'short' };
  return <RelativeTime date={time} mode="date" format={format} timeZone="UTC" />;
}

const drawMessage = ({ from, subject, start, time, unread, flagged }: Message): ListItemContent => ({
  title: from,
  description: `${subject}${/[.?!]$/.test(subject) ? '' : '.'} ${start}`,
  meta: (
    <>
      {flagged ? (
        <>
          <Flag size="1em" />
          <VisuallyHidden>Flagged</VisuallyHidden>{' '}
        </>
      ) : null}
      <When time={time} />
    </>
  ),
  unread,
});

/** The words of 50,000 messages take a moment, so only when somebody searches. */
const words = new Map<string, string>();
function wordsOf({ id, from, subject, start }: Message): string {
  let text = words.get(id);
  if (text === undefined) words.set(id, (text = plainWords(`${from} ${subject} ${start}`)));
  return text;
}

const plural = (count: number): string => `${count.toLocaleString('en-GB')} ${count === 1 ? 'message' : 'messages'}`;

/** One message. Long lines are hard to read, also in a wide window. */
function Letters({ message, path }: { message: Message; path: string | undefined }): React.ReactElement {
  return (
    <Container width="prose" padding="none">
      <Stack gap="lg">
        <Stack gap="md">
          <Heading level={2} size="lg">
            {message.subject}
          </Heading>
          <Stack direction="row" gap="sm" align="center">
            <Avatar name={message.from} color="auto" decorative />
            <Stack gap="none">
              <Text variant="heading" render={<p />}>
                <bdi>{message.from}</bdi>
              </Text>
              <Text variant="caption" tone="secondary">
                {message.address}
              </Text>
            </Stack>
          </Stack>
          <Text variant="caption" tone="secondary">
            <When time={message.time} long />
            {path === undefined ? null : `, in ${path}`}
          </Text>
        </Stack>
        <Prose measure="none">
          <p>{message.start}</p>
          {restOf(message).map((text) => (
            <p key={text}>{text}</p>
          ))}
        </Prose>
      </Stack>
    </Container>
  );
}

export default function MailPage(): React.ReactElement {
  const { settings } = useShowcase();
  const { path } = useAddress();
  const [boxId] = useQueryState('box', 'inbox');
  const [messageId, setMessageId] = useQueryState('message', '');
  const [query, setQuery] = useQueryState('q', '');
  // On a phone one part shows at a time, and the address says which.
  const [pane, setPane] = useQueryState('pane', 'list');
  // What the server does: `slow`, `failed`, `empty`, and `busy` for a morning with a new message every two seconds.
  const [state, setState] = useQueryState('state', '');

  const [given] = React.useState(() => makeMail(50_000));
  const [arrived, setArrived] = useKept('mail-arrived', 0);
  const [selection, setSelection] = React.useState<IdSet>(() => (messageId === '' ? nothing : only(messageId)));
  const { changes, act, note, undo, last } = useChanges<Change>('mail', (ids) => {
    // What comes back is what people want to see.
    const [first] = ids;
    if (first === undefined || first === allFolders) return;
    setSelection({ mode: 'include', ids: new Set(ids) });
    if (ids.length === 1) {
      showMessage(first);
      setPane('message');
    }
  });

  /* ---- Mailboxes ---- */

  const tree = changes[allFolders]?.folders ?? folders;
  const known = React.useMemo(
    () => new Map(allBoxes([...fixedBoxes, ...tree]).map((one) => [one.box.id, one])),
    [tree],
  );
  const messages = React.useMemo(
    () => [...Array.from({ length: arrived }, (_, index) => newMail(arrived - index)), ...given],
    [arrived, given],
  );
  const current = React.useMemo(
    () => messages.map((one): Message => (changes[one.id] ? { ...one, ...changes[one.id] } : one)),
    [messages, changes],
  );
  const box = known.get(boxId);
  /** By mailbox, how many messages wait in it and in those inside it. */
  const unread = React.useMemo(() => {
    const own = new Map<string, number>();
    let flagged = 0;
    for (const one of current) {
      if (one.unread) own.set(one.box, (own.get(one.box) ?? 0) + 1);
      if (one.flagged && one.box !== 'bin') flagged += 1;
    }
    const counts = new Map([['flagged', flagged]]);
    for (const { box: one } of known.values()) {
      if (one.id === 'flagged' || one.id === 'all' || one.id === 'archive') continue;
      counts.set(
        one.id,
        allBoxes([one]).reduce((sum, inside) => sum + (own.get(inside.box.id) ?? 0), 0),
      );
    }
    return counts;
  }, [current, known]);
  const drawBox = ({ id, name }: Mailbox): TreeItemContent => {
    const count = unread.get(id) ?? 0;
    const what = id === 'flagged' ? 'flagged' : 'unread';
    return {
      icon: icons[id] ?? <Folder />,
      title: name,
      meta:
        count > 0 ? (
          <Badge appearance="count" max={999} label={`${count.toLocaleString('en-GB')} ${what}`}>
            {count}
          </Badge>
        ) : null,
    };
  };

  /* ---- The list ---- */

  const [busy, setBusy] = React.useState(state === 'slow');
  const isWaiting = busy && state !== '' && state !== 'busy';
  const isGone = state === 'failed' || state === 'empty';
  const inBox = React.useMemo(() => {
    if (isWaiting || isGone || !box) return [];
    if (box.box.id === 'all') return current.filter((one) => one.box !== 'bin' && one.box !== 'junk');
    if (box.box.id === 'flagged') return current.filter((one) => one.flagged && one.box !== 'bin');
    const inside = new Set(allBoxes([box.box]).map((one) => one.box.id));
    return current.filter((one) => inside.has(one.box));
  }, [current, box, isWaiting, isGone]);
  // The field answers at once, and the list a moment later.
  const wanted = plainWords(React.useDeferredValue(query));
  const shown = React.useMemo(
    () => (wanted === '' ? inBox : inBox.filter((one) => wordsOf(one).includes(wanted))),
    [inBox, wanted],
  );
  const message = current.find(({ id }) => id === messageId);

  /* ---- Opening ---- */

  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const latest = React.useRef(note);
  React.useLayoutEffect(() => {
    latest.current = note;
  });
  function showMessage(id: string): void {
    clearTimeout(timer.current);
    setMessageId(id);
  }
  function open(id: string): void {
    showMessage(id);
    latest.current([id], { unread: false });
  }
  const openSoon = (id: string): void => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => open(id), restBeforeOpen);
  };
  const choose = (next: IdSet): void => {
    setSelection(next);
    const [id] = next.ids;
    if (next.mode === 'include' && next.ids.size === 1 && id !== undefined) openSoon(id);
    else clearTimeout(timer.current);
  };

  const openBox = (id: string): void => {
    clearTimeout(timer.current);
    setSelection(nothing);
    navigate(addressOf(path, { box: id === 'inbox' ? null : id, message: null, q: null, pane: null }));
  };

  /* ---- What people do with messages ---- */

  const chosen = React.useMemo(() => shown.filter(({ id }) => hasId(selection, id)), [shown, selection]);
  /** What a key or a button is about: what is chosen, or else what is open. */
  const about = chosen.length > 0 ? chosen : message ? [message] : [];
  const isMany = chosen.length > 1;

  const putIn = (target: 'archive' | 'bin' | 'inbox', title: string): void => {
    const some = about.filter((one) => one.box !== target);
    if (some.length === 0) return;
    const ids = new Set(some.map(keyOf));
    act(`${some.length === 1 ? 'Message' : plural(some.length)} ${title}`, ids, { box: target });
    // In "All mail" what is archived stays where it is.
    if (boxId === 'flagged' ? target !== 'bin' : boxId === 'all' && target !== 'bin') return;
    const place = shown.findLastIndex(({ id }) => ids.has(id));
    const next =
      shown.slice(place + 1).find(({ id }) => !ids.has(id)) ??
      shown.slice(0, place + 1).findLast(({ id }) => !ids.has(id));
    setSelection(next ? only(next.id) : nothing);
    clearTimeout(timer.current);
    if (next) openSoon(next.id);
    else setMessageId('');
  };
  const isUnread = about.some((one) => one.unread);
  const isFlagged = about.length > 0 && about.every((one) => one.flagged);
  const mark = (part: Partial<Change>, title: string): void => {
    // Or the message would become read again a moment later.
    clearTimeout(timer.current);
    if (about.length > 0)
      act(`${about.length === 1 ? 'Message' : plural(about.length)} ${title}`, about.map(keyOf), part);
  };
  const archive = (): void => putIn('archive', 'archived');
  const remove = (): void => putIn('bin', 'put in the bin');
  const toggleUnread = (): void => mark({ unread: !isUnread }, isUnread ? 'marked as read' : 'marked as unread');
  const toggleFlag = (): void => mark({ flagged: !isFlagged }, isFlagged ? 'without a flag' : 'flagged');

  /** Single letters, so only while the keys are in the list. */
  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || event.defaultPrevented) return;
    const does: Readonly<Record<string, () => void>> = {
      e: archive,
      u: toggleUnread,
      f: toggleFlag,
      delete: remove,
      backspace: remove,
    };
    const action = does[event.key.toLowerCase()];
    if (event.key === 'Escape' && isMany) {
      event.preventDefault();
      choose(only((chosen.find(({ id }) => id === messageId) ?? chosen[0]!).id));
    } else if (action) {
      event.preventDefault();
      action();
    }
  };

  /* ---- New mail ---- */

  const load = async (): Promise<void> => {
    setBusy(true);
    await pause(700);
    setBusy(false);
    if (state === '' || state === 'busy') setArrived((before) => before + 1);
    else setState('');
  };
  const arrive = React.useEffectEvent(() => {
    setBusy(false);
    setState('');
  });
  React.useEffect(() => {
    if (state !== 'slow') return;
    const wait = setTimeout(() => arrive(), 4000);
    return () => clearTimeout(wait);
  }, [state]);
  React.useEffect(() => {
    if (state !== 'busy') return;
    const clock = setInterval(() => setArrived((before) => before + 1), 2000);
    return () => clearInterval(clock);
  }, [state, setArrived]);

  /* ---- What people see ---- */

  const searchRef = React.useRef<HTMLInputElement>(null);
  useSearchKey(searchRef);
  const [searching, setSearching] = React.useState(false);
  const title = box?.box.name ?? 'No such mailbox';
  const waiting = boxId === 'flagged' ? 0 : inBox.reduce((sum, one) => sum + (one.unread ? 1 : 0), 0);
  let count = plural(shown.length);
  if (busy && isWaiting) count = 'Loading…';
  else if (state === 'failed') count = 'Not available';
  else if (wanted !== '') count = `${shown.length.toLocaleString('en-GB')} of ${plural(inBox.length)}`;

  let empty = (
    <EmptyState size="sm" icon={<MailCheck />} title={`Nothing in ${title}`}>
      {boxId === 'inbox' ? 'Everything has an answer or a place. New mail comes by itself.' : 'No message is in here.'}
    </EmptyState>
  );
  if (state === 'failed') {
    empty = (
      <EmptyState size="sm" kind="error" title="The mail does not come" onRetry={() => void load()}>
        The mail server does not answer. New messages wait there, and nothing is lost.
      </EmptyState>
    );
  } else if (!box) {
    empty = (
      <EmptyState
        size="sm"
        title="This mailbox is not here"
        actions={<Button onClick={() => openBox('inbox')}>Open the inbox</Button>}
      >
        Somebody took it away, or the link is not complete.
      </EmptyState>
    );
  } else if (wanted !== '') {
    empty = (
      <EmptyState
        size="sm"
        kind="no-results"
        title={`Nothing with “${query}” in ${title}`}
        actions={
          <>
            <Button onClick={() => setQuery('')}>Clear search</Button>
            {boxId === 'all' ? null : (
              <Button onClick={() => navigate(addressOf(path, { box: 'all', message: null }))}>Search all mail</Button>
            )}
          </>
        }
      />
    );
  }

  const tools = (
    <Toolbar label="What to do with the message">
      <ToolbarButton
        icon={<Archive />}
        shortcut="E"
        disabled={!about.some((one) => one.box !== 'archive')}
        onClick={archive}
      >
        Archive
      </ToolbarButton>
      <ToolbarButton
        icon={<Trash2 />}
        shortcut="Delete"
        disabled={!about.some((one) => one.box !== 'bin')}
        onClick={remove}
      >
        Put in the bin
      </ToolbarButton>
      <ToolbarButton
        icon={isUnread ? <MailOpen /> : <Letter />}
        shortcut="U"
        disabled={about.length === 0}
        onClick={toggleUnread}
      >
        {isUnread ? 'Mark as read' : 'Mark as unread'}
      </ToolbarButton>
      <ToolbarButton
        icon={<Flag />}
        shortcut="F"
        pressed={isFlagged}
        disabled={about.length === 0}
        onClick={toggleFlag}
      >
        Flag
      </ToolbarButton>
    </Toolbar>
  );

  let reading = (
    <EmptyState icon={<Letter />} title="No message is open">
      Choose one in the list. The arrow keys go on to the next.
    </EmptyState>
  );
  if (isMany) {
    reading = (
      <EmptyState
        icon={<Mails />}
        title={`${plural(chosen.length)} chosen`}
        actions={<Button onClick={() => choose(only(chosen[0]!.id))}>Choose only the first</Button>}
      >
        The buttons above are about all of them.
      </EmptyState>
    );
  } else if (message) {
    reading = <Letters key={message.id} message={message} path={known.get(message.box)?.path.join(', ')} />;
  } else if (messageId !== '') {
    reading = (
      <EmptyState title="This message is not here">Somebody deleted it, or the link is not complete.</EmptyState>
    );
  }

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title={title}
      subtitle={waiting > 0 ? `${waiting.toLocaleString('en-GB')} unread` : undefined}
      breadcrumbs={[
        { label: 'Mail', href: '#mail', onClick: (event) => event.preventDefault() },
        ...(box?.path ?? [title]).map((label) => ({ label })),
      ]}
      search={
        <TextField
          ref={searchRef}
          type="search"
          aria-label={`Search in ${title}`}
          aria-keyshortcuts="/"
          placeholder={`Search in ${title}`}
          value={query}
          onValueChange={(text) => {
            setQuery(text);
            if (pane !== 'list') setPane('list');
          }}
        />
      }
      account={<AccountMenu app="mail" onCommands={() => setSearching(true)} />}
      actions={
        <>
          <ToolbarButton icon={<Undo2 />} shortcut="Mod+Z" disabled={last === undefined} onClick={undo}>
            Undo
          </ToolbarButton>
          <ToolbarButton icon={<RefreshCw />} loading={busy} onClick={() => void load()}>
            Get mail
          </ToolbarButton>
        </>
      }
      content="flush"
      windowState={settings.window}
    >
      <SplitView
        storageKey="veldhaven:mail"
        shown={pane}
        onShownChange={setPane}
        panes={[
          {
            id: 'boxes',
            label: 'Mailboxes',
            size: 'md',
            min: 180,
            max: 400,
            collapsible: true,
            children: (
              <Stack gap="md">
                <Tree
                  label="Mailboxes"
                  variant="nav"
                  items={fixedBoxes}
                  getKey={keyOf}
                  getName={nameOf}
                  getChildren={childrenOf}
                  renderItem={drawBox}
                  current={boxId}
                  onItemPress={({ id }) => openBox(id)}
                />
                <Stack gap="xs">
                  <Heading level={2} size="sm">
                    Folders
                  </Heading>
                  <Tree
                    label="Folders"
                    variant="nav"
                    items={tree}
                    getKey={keyOf}
                    getName={nameOf}
                    getChildren={childrenOf}
                    canOpen={() => true}
                    defaultOpen={only('harbours', 'passengers')}
                    renderItem={drawBox}
                    current={boxId}
                    onItemPress={({ id }) => openBox(id)}
                    onMove={(move) =>
                      act(
                        `${move.item.name} is ${move.parent ? `in ${move.parent.name}` : 'at the top'}`,
                        [allFolders],
                        {
                          folders: moveBox(tree, move),
                        },
                      )
                    }
                  />
                </Stack>
              </Stack>
            ),
          },
          {
            id: 'list',
            label: 'Messages',
            size: 'lg',
            min: 260,
            max: 640,
            flush: true,
            children: (
              <List
                // Another mailbox starts at its top.
                key={boxId}
                label={title}
                items={shown}
                getKey={keyOf}
                renderItem={drawMessage}
                lines="3"
                fill
                holdPlace
                selectionMode="multiple"
                selection={selection}
                onSelectionChange={choose}
                onItemPress={({ id }) => {
                  open(id);
                  setPane('message');
                }}
                onKeyDown={onKeyDown}
                current={messageId || null}
                loading={isWaiting}
                empty={empty}
              />
            ),
            footer: (
              <StatusBar
                start={
                  <StatusBarItem>
                    <output>{count}</output>
                  </StatusBarItem>
                }
                end={waiting > 0 ? <StatusBarItem>{waiting.toLocaleString('en-GB')} unread</StatusBarItem> : null}
              />
            ),
          },
          {
            id: 'message',
            label: 'The open message',
            min: 280,
            header: tools,
            children: reading,
          },
        ]}
      />
      <Palette
        app="mail"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'Mail',
            options: [
              {
                id: 'find',
                label: `Search in ${title}`,
                icon: <Search />,
                keys: '/',
                onSelect: () => searchRef.current?.focus(),
              },
              { id: 'get', label: 'Get mail', icon: <RefreshCw />, onSelect: () => void load() },
              {
                id: 'undo',
                label: last === undefined ? 'Undo' : `Undo: ${last}`,
                icon: <Undo2 />,
                keys: 'Mod+Z',
                disabled: last === undefined,
                onSelect: undo,
              },
            ],
          },
          {
            label: 'Mailboxes',
            options: [...known.values()].map(({ box: one, path: names }) => ({
              id: `box-${one.id}`,
              label: names.join(', '),
              icon: icons[one.id] ?? <Folder />,
              onSelect: () => openBox(one.id),
            })),
          },
        ]}
      />
    </AppShell>
  );
}
