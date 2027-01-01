import {
  AppShell,
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  EmptyState,
  Field,
  Form,
  IconButton,
  Item,
  ItemGroup,
  MenuItem,
  Select,
  Sidebar,
  SidebarItem,
  SidebarSection,
  Stack,
  Switch,
  Text,
  TextArea,
  TextField,
  toast,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from '@helico-tech/ui';
import { SortableList } from '@helico-tech/ui/tree';
import {
  ArrowDown,
  ArrowUp,
  CalendarArrowDown,
  CalendarDays,
  CircleCheck,
  Flag,
  Info,
  Inbox,
  Keyboard,
  List,
  ListIndentDecrease,
  ListIndentIncrease,
  ListOrdered,
  ListPlus,
  ListX,
  PencilLine,
  Plus,
  Redo2,
  Repeat2,
  Search,
  Sun,
  Trash2,
  Undo2,
  Waves,
} from 'lucide-react';
import * as React from 'react';
import { flushSync } from 'react-dom';
import {
  dayName,
  initialTasks,
  isLate,
  lateness,
  periodName,
  type TaskList,
  taskLists,
  todayDate,
} from '../data/tasks';
import { plainWords } from '../data/plain-words';
import { addressOf, navigate, useAddress, useQueryState, useShowcase } from '../settings';
import { caretPlace, letterAt } from '../todo/caret';
import {
  addDays,
  endOf,
  indexOf,
  move,
  parentOf,
  readLines,
  type Repeat,
  shiftLevel,
  type Task,
} from '../todo/outline';
import { type TodoAction, useTodo } from '../todo/store';
import { AccountMenu } from './parts/account';
import { Palette } from './parts/palette';
import { useSearchKey } from './parts/search-key';
import { useNarrow } from './parts/use-narrow';

const smartViews = [
  { id: 'today', name: 'Today', icon: <Sun />, has: ({ due }: Task) => due !== '' && due <= todayDate },
  { id: 'planned', name: 'Planned', icon: <CalendarDays />, has: ({ due }: Task) => due !== '' },
  { id: 'important', name: 'Important', icon: <Flag />, has: ({ important }: Task) => important },
] as const;

const repeats: Record<Repeat, string> = {
  never: 'Never',
  daily: 'Every day',
  weekly: 'Every week',
  monthly: 'Every month',
  yearly: 'Every year',
};
const repeatOptions = (Object.keys(repeats) as Repeat[]).map((value) => ({ value, label: repeats[value] }));

const keys: readonly (readonly [keys: string, what: string])[] = [
  ['Enter', 'Start the next task. In the middle of the words: split the task.'],
  ['Backspace', 'In an empty task: delete it and go up.'],
  ['↑ and ↓', 'Go to the task above or below.'],
  ['Tab and ⇧Tab', 'Indent or outdent the task.'],
  ['⌥↑ and ⌥↓', 'Move the task, with everything below it.'],
  ['⌘Enter', 'Tick the task off, or not.'],
  ['⌘Z and ⇧⌘Z', 'Undo, or redo.'],
  ['Escape, then Tab', 'Leave the list.'],
  ['/', 'Search in every list.'],
];

/** The field at the end of a list, which makes new tasks. */
const newRow = 'new';
const makeId = (): string => crypto.randomUUID();
const emptyTask: Omit<Task, 'id' | 'list'> = {
  title: '',
  level: 0,
  done: false,
  important: false,
  due: '',
  repeat: 'never',
  notes: '',
};

const plural = (count: number, one: string, more: string): string => `${count} ${count === 1 ? one : more}`;

interface Node {
  task: Task;
  below: Node[];
}

/** Tasks below the closest one above them that is in view. */
function treeOf(all: readonly Task[], shown: readonly Task[]): Node[] {
  const nodes = new Map(shown.map((task): [string, Node] => [task.id, { task, below: [] }]));
  const top: Node[] = [];
  all.forEach((task, index) => {
    const node = nodes.get(task.id);
    if (!node) return;
    let above = parentOf(all, index);
    while (above !== -1 && !nodes.has(all[above]!.id)) above = parentOf(all, above);
    (above === -1 ? top : nodes.get(all[above]!.id)!.below).push(node);
  });
  return top;
}

const inOrder = (nodes: readonly Node[]): Task[] => nodes.flatMap(({ task, below }) => [task, ...inOrder(below)]);

function groupBy(tasks: readonly Task[], nameOf: (task: Task) => string): { name: string; nodes: Node[] }[] {
  const groups = new Map<string, Node[]>();
  for (const task of tasks) {
    const node: Node = { task, below: [] };
    const group = groups.get(nameOf(task));
    if (group) group.push(node);
    else groups.set(nameOf(task), [node]);
  }
  return [...groups].map(([name, nodes]) => ({ name, nodes }));
}

interface RowActions {
  register: (id: string, input: HTMLElement | null) => void;
  rename: (id: string, title: string) => void;
  tick: (id: string, done: boolean) => void;
  showDetails: (id: string) => void;
}

interface RowPartProps {
  task: Task;
  /** The one that the Tab key goes to. All others are reached with the arrow keys. */
  tabStop: boolean;
  actions: RowActions;
}

/** The facts at the end of the row, for people who hear only the field that they are in. */
function factsOf(task: Task): string | undefined {
  const facts = [
    task.done ? 'Done' : '',
    task.important ? 'Important' : '',
    isLate(task) ? lateness(task) : task.due && dayName(task.due),
    task.repeat === 'never' ? '' : repeats[task.repeat],
  ];
  return facts.filter(Boolean).join(', ') || undefined;
}

const RowTitle = React.memo(function RowTitle({ task, tabStop, actions }: RowPartProps): React.ReactElement {
  return (
    <TextField
      ref={(input) => actions.register(task.id, input)}
      appearance="plain"
      aria-label="Task"
      aria-description={factsOf(task)}
      autoComplete="off"
      dir="auto"
      enterKeyHint="next"
      placeholder="Task without a name"
      tabIndex={tabStop ? 0 : -1}
      value={task.title}
      onValueChange={(title) => actions.rename(task.id, title)}
    />
  );
});

const RowBox = React.memo(function RowBox({ task, tabStop, actions }: RowPartProps): React.ReactElement {
  return (
    <Checkbox
      aria-label={`Done: ${task.title || 'new task'}`}
      tabIndex={tabStop ? 0 : -1}
      checked={task.done}
      onCheckedChange={(done) => actions.tick(task.id, done)}
    />
  );
});

const RowDetails = React.memo(function RowDetails({ task, tabStop, actions }: RowPartProps): React.ReactElement {
  return (
    <IconButton
      size="sm"
      label={`Details of ${task.title || 'new task'}`}
      tooltip={false}
      icon={<Info />}
      tabIndex={tabStop ? 0 : -1}
      onClick={() => actions.showDetails(task.id)}
    />
  );
});

/** `dir`: words that start with a number stay in their order on a page that goes from right to left. */
function RowFacts({ task, origin, steps }: { task: Task; origin?: string; steps?: string }): React.ReactElement {
  return (
    <Stack direction="row" gap="sm" align="center" wrap={origin !== undefined}>
      {origin ? (
        <Text variant="caption" tone="secondary" dir="auto">
          {origin}
        </Text>
      ) : null}
      {steps ? (
        <Text variant="caption" tone="secondary" dir="auto">
          {steps}
        </Text>
      ) : null}
      {task.important || task.due ? (
        // Together, also when there is no room for them on the first line.
        <Stack direction="row" gap="sm" align="center">
          {task.important ? (
            <Text variant="caption" tone="warning">
              <Flag aria-label="Important" />
            </Text>
          ) : null}
          {task.due ? (
            <Text variant="caption" tone={isLate(task) ? 'danger' : 'secondary'} dir="auto">
              {task.repeat === 'never' ? null : <Repeat2 aria-label={repeats[task.repeat]} />}{' '}
              {isLate(task) ? lateness(task) : dayName(task.due)}
            </Text>
          ) : null}
        </Stack>
      ) : null}
    </Stack>
  );
}

function Details({
  task,
  lists,
  onChange,
  onList,
  onDelete,
}: {
  task: Task | undefined;
  lists: readonly TaskList[];
  onChange: (part: Partial<Task>) => void;
  onList: (list: string) => void;
  onDelete: () => void;
}): React.ReactElement {
  if (!task) {
    return (
      <EmptyState size="sm" title="No task is open">
        Choose a task to see its details.
      </EmptyState>
    );
  }
  const days: [string, string][] = [
    ['', 'No date'],
    [todayDate, 'Today'],
    [addDays(todayDate, 1), 'Tomorrow'],
    [addDays(todayDate, 2), 'Monday'],
    [addDays(todayDate, 7), 'Next Saturday'],
    [addDays(todayDate, 30), 'In 30 days'],
  ];
  if (!days.some(([day]) => day === task.due)) days.push([task.due, dayName(task.due)]);
  return (
    <Stack gap="lg">
      <Field label="Task" orientation="vertical">
        <TextArea
          minRows={1}
          dir="auto"
          value={task.title}
          // One line of words, also when it is long: Enter means nothing here.
          onValueChange={(title) => onChange({ title: title.replaceAll(/\s*\n\s*/g, ' ') })}
        />
      </Field>
      <Field label="Important">
        <Switch checked={task.important} onCheckedChange={(important) => onChange({ important })} />
      </Field>
      <Field label="Day" orientation="vertical">
        <Select
          items={days.map(([value, label]) => ({
            value,
            label,
            description: value === '' || label === dayName(value) ? undefined : dayName(value),
          }))}
          value={task.due}
          onValueChange={(due) => onChange(due === '' ? { due, repeat: 'never' } : { due })}
        />
      </Field>
      <Field
        label="Repeat"
        orientation="vertical"
        disabled={task.due === ''}
        description={task.due === '' ? 'Choose a day first.' : undefined}
      >
        <Select items={repeatOptions} value={task.repeat} onValueChange={(repeat) => onChange({ repeat })} />
      </Field>
      <Field label="List" orientation="vertical">
        <Select
          items={lists.map(({ id, name }) => ({ value: id, label: name }))}
          value={task.list}
          onValueChange={onList}
        />
      </Field>
      <Field label="Notes" orientation="vertical">
        <TextArea minRows={4} dir="auto" value={task.notes} onValueChange={(notes) => onChange({ notes })} />
      </Field>
      <Stack direction="row">
        <Button tone="danger" icon={<Trash2 />} onClick={onDelete}>
          Delete task
        </Button>
      </Stack>
    </Stack>
  );
}

/** Asks for the name of a list, of a new one or of one that is there. */
function ListName({
  open,
  list,
  names,
  finalFocus,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  /** The one that gets another name. */
  list: TaskList | undefined;
  /** The lists that are there. */
  names: readonly string[];
  finalFocus: React.RefObject<HTMLElement | null> | undefined;
  onOpenChange: (open: boolean) => void;
  onSave: (name: string) => void;
}): React.ReactElement {
  const formId = React.useId();
  const takenNames = new Set(names.filter((name) => name !== list?.name).map(plainWords));
  return (
    <Dialog
      title={list ? 'Rename list' : 'New list'}
      description={list ? undefined : 'For everything that belongs together, such as one trip or one ship.'}
      open={open}
      onOpenChange={onOpenChange}
      finalFocus={finalFocus}
      dismissible={false}
      size="sm"
      footer={
        <>
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" type="submit" form={formId}>
            {list ? 'Rename' : 'Add list'}
          </Button>
        </>
      }
    >
      <Form
        id={formId}
        onFormSubmit={({ name }) => {
          onSave(String(name).trim());
          onOpenChange(false);
        }}
      >
        <Field
          label="Name"
          name="name"
          orientation="vertical"
          validate={(value) => {
            const name = String(value).trim();
            if (name === '') return 'Give the list a name.';
            return takenNames.has(plainWords(name)) ? 'There is a list with this name.' : null;
          }}
        >
          <TextField autoComplete="off" defaultValue={list?.name} />
        </Field>
      </Form>
    </Dialog>
  );
}

function Shortcuts({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): React.ReactElement {
  return (
    <Dialog
      title="Keyboard shortcuts"
      open={open}
      onOpenChange={onOpenChange}
      footer={<DialogClose variant="primary">Close</DialogClose>}
    >
      <ItemGroup aria-label="Keyboard shortcuts" size="sm">
        {keys.map(([key, what]) => (
          <Item key={key} title={what} meta={key} />
        ))}
      </ItemGroup>
    </Dialog>
  );
}

const nothing: ReadonlySet<string> = new Set();

export default function Todo(): React.ReactElement {
  const { settings } = useShowcase();
  const { path } = useAddress();
  const [viewId] = useQueryState('list', 'today');
  const [query, setQuery] = useQueryState('q', '');
  const [show, setShow] = useQueryState('show', 'open');
  const [sort, setSort] = useQueryState('sort', 'hand');
  const [linkedTask] = useQueryState('task', '');
  const [state, dispatch] = useTodo({ lists: taskLists, tasks: initialTasks });
  const { lists, tasks } = state;

  const [currentId, setCurrentId] = React.useState(linkedTask);
  const [detailsOpen, setDetailsOpen] = React.useState(linkedTask !== '');
  const [draft, setDraft] = React.useState('');
  // Which list gets a name, or none for a new one. It stays the same while the dialog moves away.
  const [namedList, setNamedList] = React.useState<TaskList>();
  const [namingList, setNamingList] = React.useState(false);
  const [listAdded, setListAdded] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [sortingLists, setSortingLists] = React.useState(false);
  // What people changed stays in view until they look at something else, also when it does not belong there any more.
  const [kept, setKept] = React.useState<ReadonlySet<string>>(() => new Set([linkedTask]));
  const keep = (...ids: string[]): void => setKept((before) => new Set([...before, ...ids]));

  const narrow = useNarrow();
  const words = plainWords(query);
  const smartView = smartViews.find(({ id }) => id === viewId);
  const list = smartView ? undefined : (lists.find(({ id }) => id === viewId) ?? lists[0]);
  const viewName = smartView?.name ?? list?.name ?? '';
  const byHand = !words && list !== undefined && sort === 'hand';

  const belongsHere = (task: Task): boolean => {
    if (words) return plainWords(`${task.title} ${task.notes}`).includes(words);
    return smartView ? smartView.has(task) : task.list === list?.id;
  };
  const inView = tasks.filter(belongsHere);
  const isShown = (task: Task): boolean => kept.has(task.id) || show === 'all' || task.done === (show === 'done');
  const keptElsewhere = list && !words ? [] : tasks.filter((task) => kept.has(task.id) && !inView.includes(task));
  const shown = tasks.filter((task) => (inView.includes(task) && isShown(task)) || keptElsewhere.includes(task));

  /** Where a task comes from, in a view that does not show it: below which one, or in which list. */
  const originOf = (task: Task): string | undefined => {
    if (byHand) return undefined;
    const parent = tasks[parentOf(tasks, indexOf(tasks, task.id))];
    const names = [list || viewId === 'important' || words ? undefined : listName(task.list), parent?.title];
    return names.filter(Boolean).join(', ') || undefined;
  };
  const listName = (id: string): string => lists.find((one) => one.id === id)?.name ?? '';
  let groups: { name: string; nodes: Node[] }[];
  if (byHand) groups = [{ name: '', nodes: treeOf(tasks, shown) }];
  else {
    const byDay = shown.toSorted((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    if (words || viewId === 'important') groups = groupBy(shown, (task) => listName(task.list));
    else if (list) groups = [{ name: '', nodes: byDay.map((task) => ({ task, below: [] })) }];
    else groups = groupBy(byDay, (task) => (task.due ? periodName(task.due) : 'No date'));
  }
  const rows = groups.flatMap(({ nodes }) => inOrder(nodes));
  const current = rows.find(({ id }) => id === currentId);
  const tabStop = current?.id ?? rows[0]?.id;

  const openCount = inView.filter(({ done }) => !done).length;
  const doneCount = inView.length - openCount;
  const lateCount = inView.filter(isLate).length;

  /* ---- The text cursor ---- */

  const inputs = React.useRef(new Map<string, HTMLInputElement>());
  const leaving = React.useRef(false);
  const wanted = React.useRef<string | null>(null);
  const newRowRef = React.useRef<HTMLElement>(null);

  const focusRow = (id: string | undefined, place: number | 'end'): boolean => {
    const input = id === undefined ? undefined : inputs.current.get(id);
    if (!input) return false;
    input.focus();
    const at = place === 'end' ? input.value.length : place;
    input.setSelectionRange(at, at);
    return true;
  };
  const focusBeside = (id: string, by: -1 | 1, from: HTMLInputElement): boolean => {
    const ids = [...rows.map((task) => task.id), newRow];
    const next = inputs.current.get(ids[ids.indexOf(id) + by] ?? '');
    if (!next) return false;
    return focusRow(ids[ids.indexOf(id) + by], letterAt(next, caretPlace(from)));
  };
  const idOf = (target: EventTarget): string | undefined =>
    [...inputs.current].find(([, input]) => input === target)?.[0];

  // A row that went to another level is a new field, so the cursor must be put back.
  const { caret } = state;
  React.useLayoutEffect(() => {
    if (caret) focusRow(caret.id, caret.at);
  }, [caret]);
  React.useLayoutEffect(() => {
    if (wanted.current !== null && focusRow(wanted.current, 'end')) wanted.current = null;
  });
  React.useEffect(() => {
    if (linkedTask) inputs.current.get(linkedTask)?.scrollIntoView({ block: 'center' });
    // oxlint-disable-next-line react/exhaustive-deps -- Only for the link that opened the page.
  }, []);

  // A link to a list that does not exist here, or a new list that was undone.
  const isUnknown = smartView === undefined && list?.id !== viewId;
  React.useEffect(() => {
    if (isUnknown) navigate(addressOf(path, { list: null }), { replace: true });
  }, [isUnknown, path]);

  // Not at once: the arrow keys go through many rows, and a browser refuses an address that changes too often.
  const taskInLink = detailsOpen ? currentId : '';
  React.useEffect(() => {
    if (taskInLink === linkedTask) return;
    const timer = setTimeout(() => navigate(addressOf(path, { task: taskInLink || null }), { replace: true }), 300);
    return () => clearTimeout(timer);
  }, [path, taskInLink, linkedTask]);

  const searchRef = React.useRef<HTMLInputElement>(null);
  useSearchKey(searchRef);

  /* ---- What people do ---- */

  /** Undo or redo, and show what changed. In another list people would not know that something did. */
  const travel = (type: 'redo' | 'undo'): void => {
    const to = state[type === 'undo' ? 'past' : 'future'].at(-1);
    const isIt = ({ id }: Task): boolean => id === to?.id;
    const comes = to?.tasks.find(isIt);
    const task = comes ?? tasks.find(isIt);
    if (task && belongsHere(task)) keep(task.id);
    else if (task) {
      setKept(new Set([task.id]));
      setCurrentId(comes ? task.id : '');
      if (comes) wanted.current = task.id;
      navigate(addressOf(path, { list: task.list, q: null }));
    }
    dispatch({ type });
  };

  const undoWithKeys = React.useEffectEvent((event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && !(key === 'y' && event.ctrlKey)) return;
    const { target } = event;
    // Words that are not a part of a task yet: the browser undoes those.
    if (
      target === searchRef.current ||
      namingList ||
      searching ||
      shortcutsOpen ||
      (target === inputs.current.get(newRow) && draft !== '')
    )
      return;
    event.preventDefault();
    travel(key === 'y' || event.shiftKey ? 'redo' : 'undo');
  });
  React.useEffect(() => {
    addEventListener('keydown', undoWithKeys);
    return () => removeEventListener('keydown', undoWithKeys);
  }, []);

  const openView = (id: string): void => {
    setKept(nothing);
    setCurrentId('');
    navigate(addressOf(path, { list: id === 'today' ? null : id, q: null, task: null }));
  };
  const search = (text: string): void => {
    setKept(nothing);
    setQuery(text);
  };
  /** What a new task needs to belong in the view that is open. */
  const partOfView = (beside?: Task): Partial<Task> => {
    if (viewId === 'today') return { due: todayDate };
    if (viewId === 'important') return { important: true };
    if (viewId === 'planned') return { due: beside?.due || todayDate };
    return byHand ? {} : { due: beside?.due ?? '' };
  };
  const add = (lines: readonly { title: string; level?: number; done?: boolean }[]): void => {
    const added = lines.map((line): Task => {
      return { ...emptyTask, ...partOfView(), ...line, id: makeId(), list: list?.id ?? lists[0]?.id ?? '' };
    });
    keep(...added.map(({ id }) => id));
    setDraft('');
    dispatch({ type: 'add', tasks: added });
  };
  /** The message about the last thing that was deleted. After another change its "Undo" would undo that one. */
  const message = React.useRef<{ id: string; isNew: boolean }>(undefined);
  React.useEffect(() => {
    const { current: shownMessage } = message;
    if (shownMessage?.isNew) shownMessage.isNew = false;
    else if (shownMessage) {
      toast.close(shownMessage.id);
      message.current = undefined;
    }
  }, [lists, tasks]);
  const sayDeleted = (title: string, onUndo: () => void): void => {
    message.current = { id: toast(title, { action: { label: 'Undo', onClick: onUndo } }), isNew: true };
  };
  const deleteTask = (task: Task): void => {
    const index = rows.indexOf(task);
    const gone = new Set(tasks.slice(indexOf(tasks, task.id), endOf(tasks, indexOf(tasks, task.id))));
    const next = rows.slice(index).find((one) => !gone.has(one)) ?? rows[index - 1];
    setCurrentId(next?.id ?? '');
    dispatch({ type: 'remove', id: task.id });
    sayDeleted(`${task.title ? `“${task.title}”` : 'The task'} is deleted`, () => latest.current.travel('undo'));
    // The message stands on the page, which people cannot reach behind the details.
    if (narrow) setDetailsOpen(false);
  };
  const nameList = (one: TaskList | undefined): void => {
    setListAdded(false);
    setNamedList(one);
    setNamingList(true);
  };
  const deleteList = ({ id, name }: TaskList): void => {
    const count = tasks.filter((task) => task.list === id).length;
    dispatch({ type: 'removeList', id });
    if (list?.id === id) openView('today');
    sayDeleted(`“${name}” is deleted${count > 0 ? `, with ${plural(count, 'task', 'tasks')}` : ''}`, () => {
      latest.current.travel('undo');
      latest.current.openView(id);
    });
  };
  const tick = (id: string, done: boolean): void => {
    const nextId = makeId();
    const start = indexOf(tasks, id);
    keep(nextId, ...tasks.slice(start, endOf(tasks, start)).map((task) => task.id));
    dispatch({ type: 'done', id, done, nextId });
  };
  const change = (id: string, part: Partial<Task>): void => {
    keep(id);
    dispatch({ type: 'change', id, part });
  };

  // The rows are drawn again for each letter, so they get functions that stay the same.
  const latest = React.useRef({ change, openView, tick, travel });
  React.useLayoutEffect(() => {
    latest.current = { change, openView, tick, travel };
  });
  const [rowActions] = React.useState((): RowActions => ({
    register: (id, input) => {
      if (input instanceof HTMLInputElement) inputs.current.set(id, input);
      else inputs.current.delete(id);
    },
    rename: (id, title) => latest.current.change(id, { title }),
    tick: (id, done) => latest.current.tick(id, done),
    showDetails: (id) => {
      // Closed first: a drawer that waits on a small screen only opens for a change.
      flushSync(() => setDetailsOpen(false));
      setCurrentId(id);
      setDetailsOpen(true);
    },
  }));

  const pressEnter = (task: Task, input: HTMLInputElement): void => {
    const at = input.selectionStart ?? 0;
    if (words || (task.title === '' && !(byHand && task.level > 0))) {
      focusBeside(task.id, 1, input);
      return;
    }
    if (task.title === '') {
      dispatch({ type: 'level', id: task.id, by: -1, caret: { id: task.id, at: 0 }, isSeen: isShown });
      return;
    }
    const newId = makeId();
    keep(newId, task.id);
    if (at > 0) {
      dispatch({ type: 'split', id: task.id, at, newId, part: partOfView(task) });
      return;
    }
    const above = { ...emptyTask, ...partOfView(task), id: newId, list: task.list, level: task.level };
    dispatch({ type: 'add', tasks: [above], before: task.id, caret: { id: newId, at: 0 } });
  };

  /** Runs what a key means in the list. `false` leaves it to the browser. */
  const press = (event: React.KeyboardEvent, id: string, input: HTMLInputElement): boolean => {
    const { key, altKey, shiftKey } = event;
    const command = event.metaKey || event.ctrlKey;
    const isLeaving = leaving.current;
    leaving.current = key === 'Escape' || (isLeaving && key === 'Shift');
    const task = rows.find((one) => one.id === id);
    const step = { ArrowDown: 1, ArrowUp: -1 }[key] as -1 | 1 | undefined;
    if (step && !command && !shiftKey && !altKey) return focusBeside(id, step, input);
    if (!task) {
      if (key === 'Tab' && !shiftKey && !command && !altKey && !isLeaving && byHand && draft.trim() !== '') {
        const added: Task = { ...emptyTask, title: draft.trim(), id: makeId(), list: list.id };
        keep(added.id);
        setDraft('');
        dispatch({ type: 'add', tasks: [added], caret: { id: added.id, at: 'end' }, below: isShown });
        return true;
      }
      if (key === 'Enter' && draft.trim() !== '') add([{ title: draft.trim() }]);
      if (key === 'Backspace' && draft === '') return focusBeside(id, -1, input);
      return key === 'Enter';
    }
    const place = { id, at: input.selectionStart ?? 0 };
    if (key === 'Enter' && command) tick(id, !task.done);
    else if (key === 'Enter') pressEnter(task, input);
    else if (step && altKey && !command) {
      if (byHand) dispatch({ type: 'move', id, by: step, caret: place, isSeen: isShown });
    } else if (key === 'Tab' && byHand && !isLeaving && !command && !altKey) {
      dispatch({ type: 'level', id, by: shiftKey ? -1 : 1, caret: place, isSeen: isShown });
    } else if (key === 'Backspace' && task.title === '') {
      const index = rows.indexOf(task);
      const next = rows[index - 1] ?? rows[index + 1];
      dispatch({
        type: 'remove',
        id,
        keepBelow: true,
        caret: { id: next?.id ?? newRow, at: index > 0 ? 'end' : 0 },
      });
    } else return false;
    return true;
  };

  const listEvents: Pick<React.ComponentProps<'div'>, 'onBlur' | 'onFocus' | 'onKeyDown' | 'onPaste'> = {
    onKeyDown: (event) => {
      const id = idOf(event.target);
      // Enter in a word of Japanese chooses the letters.
      if (id === undefined || event.nativeEvent.isComposing) return;
      if (press(event, id, event.target as HTMLInputElement)) event.preventDefault();
    },
    onPaste: (event) => {
      const id = idOf(event.target);
      const lines = readLines(event.clipboardData.getData('text/plain'));
      if (id === undefined || lines.length < 2) return;
      event.preventDefault();
      if (id === newRow) {
        add(lines);
        return;
      }
      const { value, selectionStart, selectionEnd } = event.target as HTMLInputElement;
      const ids = lines.map(makeId);
      keep(id, ...ids);
      dispatch({
        type: 'paste',
        id,
        before: value.slice(0, selectionStart ?? 0),
        after: value.slice(selectionEnd ?? 0),
        lines,
        ids,
      });
    },
    onFocus: (event) => {
      const id = idOf(event.target);
      leaving.current = false;
      if (id !== undefined && id !== newRow) setCurrentId(id);
    },
    onBlur: (event) => {
      const id = idOf(event.target);
      if (id === undefined) return;
      dispatch({ type: 'stopTyping' });
      // Only the window lost the focus, or a button of the toolbar is about to do something with this task.
      if (document.activeElement === event.target || event.relatedTarget?.closest('[role="toolbar"]')) return;
      if (id === newRow) {
        if (draft.trim() !== '') add([{ title: draft.trim() }]);
        return;
      }
      const start = indexOf(tasks, id);
      const task = tasks[start];
      if (task?.title.trim() !== '' || task.notes !== '' || detailsOpen || endOf(tasks, start) > start + 1) return;
      dispatch({ type: 'remove', id });
    },
  };

  type Shift = Extract<TodoAction, { type: 'level' | 'move' }>['type'];
  const can = (action: Shift, by: -1 | 1): boolean =>
    current !== undefined &&
    byHand &&
    (action === 'move' ? move : shiftLevel)(tasks, current.id, by, isShown) !== tasks;
  const act = (action: Shift, by: -1 | 1) => (): void => {
    if (current) dispatch({ type: action, id: current.id, by, isSeen: isShown });
  };

  const startTask = (): void => {
    if (words) search('');
    wanted.current = newRow;
    if (!words) focusRow(newRow, 'end');
  };

  /* ---- What people see ---- */

  const drawRows = (nodes: readonly Node[]): React.ReactElement[] =>
    nodes.map(({ task, below }) => {
      const start = byHand ? indexOf(tasks, task.id) : -1;
      const steps = byHand ? tasks.slice(start + 1, endOf(tasks, start)) : [];
      const part = { task, tabStop: task.id === tabStop, actions: rowActions };
      const origin = originOf(task);
      const facts = {
        task,
        steps: steps.length > 0 ? `${steps.filter(({ done }) => done).length} of ${steps.length}` : undefined,
      };
      const hasFacts = facts.steps !== undefined || task.important || task.due !== '';
      return (
        <Item
          key={task.id}
          selected={task.id === current?.id}
          media={<RowBox {...part} />}
          title={<RowTitle {...part} />}
          // Beside the name they leave room for three letters of it on a phone.
          description={narrow && hasFacts ? <RowFacts {...facts} origin={origin ?? ''} /> : origin}
          meta={hasFacts && !narrow ? <RowFacts {...facts} /> : undefined}
          actions={<RowDetails {...part} />}
        >
          {below.length > 0 ? (
            <ItemGroup aria-label={`Below ${task.title || 'a new task'}`}>{drawRows(below)}</ItemGroup>
          ) : undefined}
        </Item>
      );
    });

  const lines = groups.filter(({ nodes }) => nodes.length > 0);
  // The most important number first, because a small screen shows only that one.
  let counts = [`${openCount} open`, `${doneCount} done`];
  if (words) counts = [`${plural(inView.length, 'task', 'tasks')} found`];
  else if (lateCount > 0) counts = [`${lateCount} late`, `${openCount} open`];
  else if (inView.length === 0) counts = ['No tasks'];

  let empty: React.ReactNode = null;
  if (rows.length === 0 && words) {
    empty = (
      <EmptyState
        kind="no-results"
        title={`Nothing with “${query.trim()}”`}
        actions={
          <>
            {inView.length > 0 ? <Button onClick={() => setShow('all')}>Show all tasks</Button> : null}
            <Button onClick={() => search('')}>Clear the search</Button>
          </>
        }
      >
        {inView.length > 0
          ? `${plural(inView.length, 'task has', 'tasks have')} these words, but not in this view.`
          : 'We looked in the words and the notes of every list.'}
      </EmptyState>
    );
  } else if (rows.length === 0 && show === 'done') {
    empty = <EmptyState title="Nothing is done here yet" />;
  } else if (rows.length === 0 && inView.length > 0) {
    empty = (
      <EmptyState
        icon={<CircleCheck />}
        title="Everything is done"
        actions={<Button onClick={() => setShow('done')}>Show what is done</Button>}
      >
        {plural(inView.length, 'task is', 'tasks are')} ticked off.
      </EmptyState>
    );
  } else if (rows.length === 0) {
    empty = smartView ? (
      <EmptyState title="Nothing here">Enjoy the sea.</EmptyState>
    ) : (
      <EmptyState title="This list is empty">Write the first task, or paste a few lines.</EmptyState>
    );
  }

  let hint: string | undefined;
  if (!narrow) {
    hint = byHand
      ? 'Enter starts the next task and Tab indents it. Escape, then Tab, leaves the list.'
      : 'Enter starts the next task.';
  }

  return (
    <AppShell
      product={{ name: 'Veldhaven Ferries', icon: <Waves /> }}
      title={words ? 'Search' : viewName}
      subtitle={<output dir="auto">{narrow ? counts[0] : counts.join(', ')}</output>}
      breadcrumbs={[
        { label: 'To-do', href: '#today', onClick: (event) => (event.preventDefault(), openView('today')) },
        { label: words ? 'Search' : viewName },
      ]}
      search={
        <TextField
          ref={searchRef}
          type="search"
          aria-label="Search tasks"
          aria-keyshortcuts="/"
          placeholder="Search tasks"
          value={query}
          onValueChange={search}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            focusRow(rows[0]?.id, 'end');
          }}
        />
      }
      account={<AccountMenu app="todo" onCommands={() => setSearching(true)} />}
      actions={
        <>
          <ToolbarButton
            icon={<Undo2 />}
            shortcut="⌘Z"
            disabled={state.past.length === 0}
            onClick={() => travel('undo')}
          >
            Undo
          </ToolbarButton>
          <ToolbarButton
            icon={<Redo2 />}
            shortcut="⇧⌘Z"
            disabled={state.future.length === 0}
            onClick={() => travel('redo')}
          >
            Redo
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton
            icon={<ListIndentDecrease />}
            shortcut="⇧Tab"
            disabled={!can('level', -1)}
            onClick={act('level', -1)}
          >
            Outdent
          </ToolbarButton>
          <ToolbarButton
            icon={<ListIndentIncrease />}
            shortcut="Tab"
            disabled={!can('level', 1)}
            onClick={act('level', 1)}
          >
            Indent
          </ToolbarButton>
          <ToolbarButton icon={<ArrowUp />} shortcut="⌥↑" disabled={!can('move', -1)} onClick={act('move', -1)}>
            Move up
          </ToolbarButton>
          <ToolbarButton icon={<ArrowDown />} shortcut="⌥↓" disabled={!can('move', 1)} onClick={act('move', 1)}>
            Move down
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton icon={<Plus />} primary onClick={startTask}>
            New task
          </ToolbarButton>
        </>
      }
      views={
        <Toolbar label="Views">
          <ToolbarGroup label="Show">
            {(['open', 'done', 'all'] as const).map((one) => (
              <ToolbarButton
                key={one}
                pressed={show === one}
                onClick={() => {
                  setKept(nothing);
                  setShow(one);
                }}
              >
                {{ open: 'Open', done: 'Done', all: 'All' }[one]}
              </ToolbarButton>
            ))}
          </ToolbarGroup>
        </Toolbar>
      }
      viewActions={
        <>
          {list && !words ? (
            <ToolbarButton
              icon={<CalendarArrowDown />}
              pressed={sort === 'day'}
              onClick={() => setSort(sort === 'day' ? 'hand' : 'day')}
            >
              Sort by day
            </ToolbarButton>
          ) : null}
          {list && !words && list !== lists[0] ? (
            <>
              <ToolbarButton icon={<PencilLine />} onClick={() => nameList(list)}>
                Rename list
              </ToolbarButton>
              <ToolbarButton icon={<ListX />} tone="danger" onClick={() => deleteList(list)}>
                Delete list
              </ToolbarButton>
            </>
          ) : null}
          <ToolbarButton icon={<Keyboard />} onClick={() => setShortcutsOpen(true)}>
            Shortcuts
          </ToolbarButton>
        </>
      }
      sidebar={
        <Sidebar label="Lists">
          <SidebarSection>
            {smartViews.map(({ id, name, icon, has }) => (
              <SidebarItem
                key={id}
                icon={icon}
                selected={!words && viewId === id}
                badge={tasks.filter((task) => !task.done && has(task)).length || undefined}
                onClick={() => openView(id)}
              >
                {name}
              </SidebarItem>
            ))}
          </SidebarSection>
          <SidebarSection title="Lists">
            {lists.map((one, index) => {
              const { id, name } = one;
              return (
                <SidebarItem
                  key={id}
                  icon={index === 0 ? <Inbox /> : <List />}
                  selected={!words && list?.id === id}
                  badge={tasks.filter((task) => !task.done && task.list === id).length || undefined}
                  // New tasks need a place, so the first list stays.
                  menu={
                    index === 0 ? undefined : (
                      <>
                        <MenuItem icon={<PencilLine />} onClick={() => nameList(one)}>
                          Rename…
                        </MenuItem>
                        <MenuItem
                          icon={<ListOrdered />}
                          disabled={lists.length < 3}
                          onClick={() => setSortingLists(true)}
                        >
                          Order of the lists…
                        </MenuItem>
                        <MenuItem icon={<ListX />} tone="danger" onClick={() => deleteList(one)}>
                          Delete list
                        </MenuItem>
                      </>
                    )
                  }
                  onClick={() => openView(id)}
                >
                  {name}
                </SidebarItem>
              );
            })}
            <SidebarItem icon={<ListPlus />} onClick={() => nameList(undefined)}>
              New list
            </SidebarItem>
          </SidebarSection>
        </Sidebar>
      }
      inspector={
        <Details
          task={current}
          lists={lists}
          onChange={(part) => current && change(current.id, part)}
          onList={(to) => {
            if (!current) return;
            keep(current.id);
            dispatch({ type: 'toList', id: current.id, list: to });
          }}
          onDelete={() => current && deleteTask(current)}
        />
      }
      inspectorTitle="Task details"
      inspectorOpen={detailsOpen}
      onInspectorOpenChange={setDetailsOpen}
      content="page"
      windowState={settings.window}
    >
      <Stack gap="lg" {...listEvents}>
        {empty}
        {lines.map(({ name, nodes }) => (
          <ItemGroup key={name} {...(name ? { title: name } : { 'aria-label': viewName })}>
            {drawRows(nodes)}
          </ItemGroup>
        ))}
        {words || show === 'done' ? null : (
          <ItemGroup aria-label="Add to the list">
            <Item
              media={<Plus />}
              title={
                <TextField
                  ref={(input) => {
                    newRowRef.current = input;
                    rowActions.register(newRow, input);
                  }}
                  appearance="plain"
                  aria-label="New task"
                  autoComplete="off"
                  dir="auto"
                  enterKeyHint="next"
                  placeholder="New task"
                  value={draft}
                  onValueChange={setDraft}
                />
              }
              description={hint}
            />
          </ItemGroup>
        )}
      </Stack>
      <ListName
        open={namingList}
        list={namedList}
        names={[...smartViews, ...lists].map(({ name }) => name)}
        onOpenChange={setNamingList}
        // People made a list to write tasks in it.
        finalFocus={listAdded ? newRowRef : undefined}
        onSave={(name) => {
          if (namedList) {
            dispatch({ type: 'renameList', id: namedList.id, name });
            return;
          }
          const id = makeId();
          dispatch({ type: 'addList', list: { id, name } });
          openView(id);
          setListAdded(true);
        }}
      />
      <Dialog
        title="Order of the lists"
        description={`${lists[0]?.name ?? 'The first list'} stays on top, because new tasks go there.`}
        open={sortingLists}
        onOpenChange={setSortingLists}
        size="sm"
        footer={<DialogClose variant="primary">Done</DialogClose>}
      >
        <SortableList
          aria-label="Lists"
          items={lists.slice(1)}
          getKey={({ id }) => id}
          getName={({ name }) => name}
          renderItem={({ name }) => <bdi>{name}</bdi>}
          onReorder={(sorted) => dispatch({ type: 'sortLists', lists: [...lists.slice(0, 1), ...sorted] })}
        />
      </Dialog>
      <Shortcuts open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <Palette
        app="todo"
        open={searching}
        onOpenChange={setSearching}
        commands={[
          {
            label: 'To-do',
            options: [
              { id: 'new-task', label: 'New task', icon: <Plus />, onSelect: startTask },
              { id: 'new-list', label: 'New list', icon: <ListPlus />, onSelect: () => nameList(undefined) },
              {
                id: 'sort-lists',
                label: 'Order of the lists',
                icon: <ListOrdered />,
                disabled: lists.length < 3,
                onSelect: () => setSortingLists(true),
              },
              {
                id: 'search',
                label: 'Search tasks',
                icon: <Search />,
                keys: '/',
                onSelect: () => searchRef.current?.focus(),
              },
              {
                id: 'undo',
                label: 'Undo',
                icon: <Undo2 />,
                keys: 'Mod+Z',
                disabled: state.past.length === 0,
                onSelect: () => travel('undo'),
              },
              { id: 'keys', label: 'Keyboard shortcuts', icon: <Keyboard />, onSelect: () => setShortcutsOpen(true) },
            ],
          },
          {
            label: 'Lists',
            options: [...smartViews, ...lists].map(({ id, name }) => ({
              id: `list-${id}`,
              label: name,
              icon: <List />,
              onSelect: () => openView(id),
            })),
          },
        ]}
      />
    </AppShell>
  );
}
