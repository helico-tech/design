import * as React from 'react';
import { readKept, writeKept } from '../data/kept';
import type { TaskList } from '../data/tasks';
import {
  change,
  deepest,
  indexOf,
  move,
  moveToList,
  type PastedLine,
  remove,
  setDone,
  shiftLevel,
  type Task,
  withoutGaps,
} from './outline';

export interface Content {
  lists: readonly TaskList[];
  tasks: readonly Task[];
}

/** Where the text cursor must go. A new object each time, so that the same place counts twice. */
export interface Caret {
  id: string;
  /** Characters from the start, or the end of the text. */
  at: number | 'end';
}

interface Step extends Content {
  /** The task that changed after this. */
  id: string;
}

export interface TodoState extends Content {
  past: readonly Step[];
  future: readonly Step[];
  /** What the last change was about. Letters in the same field are one step to undo. */
  typing: string;
  caret: Caret | null;
}

export type TodoAction =
  | {
      type: 'add';
      tasks: readonly Task[];
      before?: string;
      caret?: Caret;
      /** A level below the task before it that people see. */
      below?: (task: Task) => boolean;
    }
  | { type: 'addList'; list: TaskList }
  | { type: 'change'; id: string; part: Partial<Omit<Task, 'id' | 'level' | 'list'>> }
  | { type: 'done'; id: string; done: boolean; nextId: string }
  | { type: 'level' | 'move'; id: string; by: -1 | 1; caret?: Caret; isSeen?: (task: Task) => boolean }
  | { type: 'paste'; id: string; before: string; after: string; lines: readonly PastedLine[]; ids: readonly string[] }
  | { type: 'redo' }
  | { type: 'removeList'; id: string }
  | { type: 'renameList'; id: string; name: string }
  | { type: 'remove'; id: string; keepBelow?: boolean; caret?: Caret }
  | { type: 'sortLists'; lists: readonly TaskList[] }
  | { type: 'split'; id: string; at: number; newId: string; part: Partial<Task> }
  | { type: 'stopTyping' }
  | { type: 'toList'; id: string; list: string }
  | { type: 'undo' };

function insert(tasks: readonly Task[], place: number, ...added: readonly Task[]): Task[] {
  return withoutGaps([...tasks.slice(0, place), ...added, ...tasks.slice(place)]);
}

/** Everything that changes the content. `null` when there is nothing to do. */
function apply(state: TodoState, action: TodoAction): (Content & { id: string; caret?: Caret | null }) | null {
  const { lists, tasks } = state;
  switch (action.type) {
    case 'add': {
      const [first] = action.tasks;
      if (!first) return null;
      const last = tasks.findLastIndex(({ list }) => list === first.list);
      let place = last === -1 ? tasks.length : last + 1;
      if (action.before !== undefined) place = indexOf(tasks, action.before);
      let next: readonly Task[] = insert(tasks, place, ...action.tasks);
      if (action.below) next = shiftLevel(next, first.id, 1, action.below);
      return { lists, tasks: next, id: first.id, caret: action.caret ?? null };
    }
    case 'addList':
      return { lists: [...lists, action.list], tasks, id: '' };
    case 'removeList':
      return {
        lists: lists.filter(({ id }) => id !== action.id),
        tasks: tasks.filter(({ list }) => list !== action.id),
        id: '',
      };
    case 'sortLists':
      return { lists: action.lists, tasks, id: '' };
    case 'renameList':
      return { lists: lists.map((one) => (one.id === action.id ? { ...one, name: action.name } : one)), tasks, id: '' };
    case 'change':
      return { lists, tasks: change(tasks, action.id, action.part), id: action.id };
    case 'done':
      return { lists, tasks: setDone(tasks, action.id, action.done, action.nextId), id: action.id };
    case 'level':
    case 'move': {
      const next = (action.type === 'move' ? move : shiftLevel)(tasks, action.id, action.by, action.isSeen);
      return next === tasks ? null : { lists, tasks: next, id: action.id, caret: action.caret };
    }
    case 'paste': {
      const start = indexOf(tasks, action.id);
      const task = tasks[start];
      if (!task) return null;
      const last = action.lines.length - 1;
      const rows = action.lines.map((line, index): Task => ({
        ...(index === 0 ? task : { ...task, notes: '', repeat: 'never' }),
        id: index === 0 ? task.id : action.ids[index]!,
        title: `${index === 0 ? action.before : ''}${line.title}${index === last ? action.after : ''}`,
        done: line.done,
        level: Math.min(deepest, task.level + line.level),
      }));
      const caret = { id: rows[last]!.id, at: rows[last]!.title.length - action.after.length };
      return {
        lists,
        tasks: insert([...tasks.slice(0, start), ...tasks.slice(start + 1)], start, ...rows),
        id: task.id,
        caret,
      };
    }
    case 'remove':
      return { lists, tasks: remove(tasks, action.id, action.keepBelow), id: action.id, caret: action.caret ?? null };
    case 'split': {
      const start = indexOf(tasks, action.id);
      const task = tasks[start];
      if (!task) return null;
      const [first, second] = [task.title.slice(0, action.at).trimEnd(), task.title.slice(action.at).trimStart()];
      const below = tasks[start + 1];
      const hasBelow = below?.list === task.list && below.level > task.level;
      const added: Task = {
        ...task,
        id: action.newId,
        title: second,
        done: false,
        due: '',
        important: false,
        repeat: 'never',
        notes: '',
        ...action.part,
        level: hasBelow ? task.level + 1 : task.level,
      };
      const caret = { id: added.id, at: 0 };
      // The same task when nothing is cut off: then taking the new one away again leaves nothing to undo.
      const shorter = first === task.title ? tasks : change(tasks, task.id, { title: first });
      return { lists, tasks: insert(shorter, start + 1, added), id: task.id, caret };
    }
    case 'toList':
      return { lists, tasks: moveToList(tasks, action.id, action.list), id: action.id };
    default:
      return null;
  }
}

const sameTasks = (a: readonly Task[], b: readonly Task[]): boolean =>
  a.length === b.length && a.every((task, index) => task === b[index]);

function step(state: TodoState, from: 'future' | 'past'): TodoState {
  const to = from === 'past' ? 'future' : 'past';
  const target = state[from].at(-1);
  if (!target) return state;
  const { id, lists, tasks } = target;
  return {
    ...state,
    lists,
    tasks,
    [from]: state[from].slice(0, -1),
    [to]: [...state[to], { id, lists: state.lists, tasks: state.tasks }],
    typing: '',
    caret: tasks.some((task) => task.id === id) ? { id, at: 'end' } : null,
  };
}

export function reduce(state: TodoState, action: TodoAction): TodoState {
  if (action.type === 'undo') return step(state, 'past');
  if (action.type === 'redo') return step(state, 'future');
  if (action.type === 'stopTyping') return state.typing === '' ? state : { ...state, typing: '' };
  const next = apply(state, action);
  if (!next) return state;
  const { lists, tasks, id, caret } = next;
  const typing = action.type === 'change' ? `${id} ${Object.keys(action.part).join(' ')}` : '';
  const last = state.past.at(-1);
  let past = state.past;
  // An empty task that people leave is as if it was never there.
  if (last && last.lists === lists && sameTasks(last.tasks, tasks)) past = past.slice(0, -1);
  else if (typing === '' || typing !== state.typing) past = [...past, { id, lists: state.lists, tasks: state.tasks }];
  return { lists, tasks, past, future: [], typing, caret: caret === undefined ? state.caret : caret };
}

/** Starts with `example`, and goes on where this tab was. What can be undone lives as long as the page. */
export function useTodo(example: Content): [TodoState, React.Dispatch<TodoAction>] {
  const [state, dispatch] = React.useReducer(reduce, undefined, () => ({
    ...readKept('todo', example),
    past: [],
    future: [],
    typing: '',
    caret: null,
  }));
  const { lists, tasks } = state;
  React.useEffect(() => writeKept('todo', { lists, tasks }), [lists, tasks]);
  return [state, dispatch];
}
