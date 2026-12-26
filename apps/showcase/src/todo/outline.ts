/**
 * A list of tasks with levels, as one flat row of tasks: what lies below a task is what follows it with a higher level.
 * Moving, pasting and undoing then need no tree. Every function gives a new list and leaves the old one alone.
 */

export type Repeat = 'daily' | 'monthly' | 'never' | 'weekly' | 'yearly';

export interface Task {
  id: string;
  list: string;
  title: string;
  /** 0 is the top. */
  level: number;
  done: boolean;
  important: boolean;
  /** A day as `2027-01-15`, or empty. */
  due: string;
  repeat: Repeat;
  notes: string;
}

export const deepest = 2;

export const indexOf = (tasks: readonly Task[], id: string): number => tasks.findIndex((task) => task.id === id);

/** The place after a task and everything below it. */
export function endOf(tasks: readonly Task[], start: number): number {
  const level = tasks[start]?.level ?? 0;
  const list = tasks[start]?.list;
  let end = start + 1;
  while (end < tasks.length && tasks[end]!.level > level && tasks[end]!.list === list) end += 1;
  return end;
}

/** The task that `index` lies below, or -1. */
export function parentOf(tasks: readonly Task[], index: number): number {
  const task = tasks[index];
  if (!task || task.level === 0) return -1;
  for (let above = index - 1; above >= 0 && tasks[above]!.list === task.list; above -= 1)
    if (tasks[above]!.level < task.level) return above;
  return -1;
}

/** No task may be more than one level below the one above it. Repairs what is left after something went away. */
export function withoutGaps(tasks: readonly Task[]): Task[] {
  let above: Task | undefined;
  return tasks.map((task) => {
    const highest = above?.list === task.list ? above.level + 1 : 0;
    above = task.level > highest ? { ...task, level: highest } : task;
    return above;
  });
}

export function change(tasks: readonly Task[], id: string, part: Partial<Task>): Task[] {
  return tasks.map((task) => (task.id === id ? { ...task, ...part } : task));
}

const withLevel = (task: Task, level: number, list = task.list): Task => ({ ...task, level, list });

type Seen = (task: Task) => boolean;
const always: Seen = () => true;

/** The sibling before (-1) or after (1) a task, or -1. */
function siblingOf(tasks: readonly Task[], index: number, by: -1 | 1): number {
  const { level, list } = tasks[index]!;
  const isBelow = (one: Task | undefined): boolean => one?.list === list && one.level > level;
  let place = by === 1 ? endOf(tasks, index) : index - 1;
  // Upwards everything below the sibling comes first.
  while (isBelow(tasks[place])) place -= 1;
  const found = tasks[place];
  return found?.list === list && found.level === level ? place : -1;
}

/**
 * Past the task before or after it on the same level, with everything below both. People do not see every task: `isSeen`
 * says which, and one that they do not see is no step.
 */
export function move(tasks: readonly Task[], id: string, by: -1 | 1, isSeen: Seen = always): readonly Task[] {
  const start = indexOf(tasks, id);
  if (start === -1) return tasks;
  const end = endOf(tasks, start);
  let other = siblingOf(tasks, start, by);
  while (other !== -1 && !isSeen(tasks[other]!)) other = siblingOf(tasks, other, by);
  if (other === -1) return tasks;
  const moving = tasks.slice(start, end);
  if (by === -1) return [...tasks.slice(0, other), ...moving, ...tasks.slice(other, start), ...tasks.slice(end)];
  const after = endOf(tasks, other);
  return [...tasks.slice(0, start), ...tasks.slice(end, after), ...moving, ...tasks.slice(after)];
}

/** A level down (1): below the task before it. A level up (-1): after the one that it lies below, with what follows. */
export function shiftLevel(tasks: readonly Task[], id: string, by: -1 | 1, isSeen: Seen = always): readonly Task[] {
  const start = indexOf(tasks, id);
  const task = tasks[start];
  if (!task) return tasks;
  const end = endOf(tasks, start);
  const moved = tasks.slice(start, end).map((one) => withLevel(one, one.level + by));
  if (by === -1) {
    return task.level === 0 ? tasks : withoutGaps([...tasks.slice(0, start), ...moved, ...tasks.slice(end)]);
  }
  let above = siblingOf(tasks, start, -1);
  while (above !== -1 && !isSeen(tasks[above]!)) above = siblingOf(tasks, above, -1);
  if (above === -1 || moved.some(({ level }) => level > deepest)) return tasks;
  const place = endOf(tasks, above);
  return [...tasks.slice(0, place), ...moved, ...tasks.slice(place, start), ...tasks.slice(end)];
}

/** What lies below it goes too, unless `keepBelow`: then that moves one level up. */
export function remove(tasks: readonly Task[], id: string, keepBelow = false): Task[] {
  const start = indexOf(tasks, id);
  if (start === -1) return [...tasks];
  const end = keepBelow ? start + 1 : endOf(tasks, start);
  return withoutGaps([...tasks.slice(0, start), ...tasks.slice(end)]);
}

/** To the end of another list, with everything below it. */
export function moveToList(tasks: readonly Task[], id: string, list: string): Task[] {
  const start = indexOf(tasks, id);
  const top = tasks[start]?.level ?? 0;
  const moving = tasks.slice(start, endOf(tasks, start)).map((task) => withLevel(task, task.level - top, list));
  const rest = remove(tasks, id);
  const last = rest.findLastIndex((task) => task.list === list);
  const place = last === -1 ? rest.length : last + 1;
  return [...rest.slice(0, place), ...moving, ...rest.slice(place)];
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The next time. A month after 31 January is the last day of February. */
export function nextDue(day: string, repeat: Repeat): string {
  if (repeat === 'daily') return addDays(day, 1);
  if (repeat === 'weekly') return addDays(day, 7);
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  const months = repeat === 'yearly' ? 12 : 1;
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(date, lastDay))).toISOString().slice(0, 10);
}

/**
 * Done, with everything below it. Not done any more, with everything that it lies below. A task that repeats leaves the
 * next one behind, with the id `nextId`, and takes it back when people did not change it.
 */
export function setDone(tasks: readonly Task[], id: string, done: boolean, nextId: string): Task[] {
  const start = indexOf(tasks, id);
  const task = tasks[start];
  if (!task) return [...tasks];
  const end = endOf(tasks, start);
  if (!done) {
    const open = new Set([start]);
    for (let above = parentOf(tasks, start); above !== -1; above = parentOf(tasks, above)) open.add(above);
    const next = tasks[end];
    const isUntouched =
      task.done &&
      task.repeat !== 'never' &&
      task.due !== '' &&
      next?.due === nextDue(task.due, task.repeat) &&
      JSON.stringify({ ...next, id: '', due: '' }) === JSON.stringify({ ...task, id: '', due: '', done: false });
    return tasks
      .map((one, index) => (open.has(index) && one.done ? { ...one, done: false } : one))
      .filter((_, index) => !isUntouched || index !== end);
  }
  const next = tasks.map((one, index) => (index >= start && index < end && !one.done ? { ...one, done: true } : one));
  if (task.repeat !== 'never' && task.due !== '' && !task.done)
    next.splice(end, 0, { ...task, id: nextId, due: nextDue(task.due, task.repeat) });
  return next;
}

export interface PastedLine {
  title: string;
  level: number;
  done: boolean;
}

/** Lines from a mail, a table or a list with dashes, numbers or boxes. A tab or two spaces is a level. */
export function readLines(text: string): PastedLine[] {
  const lines = text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const [, space = '', box = '', title = ''] =
        /^(\s*)(?:[-*•‣]\s+|\d+[.)]\s+)?(?:\[([ xX])\]\s+)?(.*?)\s*$/u.exec(line) ?? [];
      return { title, width: space.replaceAll('\t', '  ').length, done: /x/i.test(box) };
    });
  const least = Math.min(...lines.map(({ width }) => width));
  let above = -1;
  return lines.map(({ title, width, done }) => {
    above = Math.min(deepest, above + 1, Math.floor((width - least) / 2));
    return { title, level: above, done };
  });
}
