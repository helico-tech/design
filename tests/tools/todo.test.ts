import { describe, expect, test } from 'vitest';
import {
  move,
  moveToList,
  nextDue,
  readLines,
  remove,
  setDone,
  shiftLevel,
  type Task,
} from '../../apps/showcase/src/todo/outline';
import { reduce, type TodoState } from '../../apps/showcase/src/todo/store';

/** `-b` is a task b one level down. The id is its letter. */
function make(text: string, list = 'one'): Task[] {
  return text.split(' ').map((word) => {
    const title = word.replaceAll('-', '');
    const level = word.length - title.length;
    return { id: title, list, title, level, done: false, important: false, due: '', repeat: 'never', notes: '' };
  });
}
const show = (tasks: readonly Task[]): string =>
  tasks.map(({ title, level, done }) => '-'.repeat(level) + title + (done ? '*' : '')).join(' ');

describe('the outline of a to-do list', () => {
  test('a task moves past its neighbour with everything below both', () => {
    const tasks = make('a -b c -d e');
    expect(show(move(tasks, 'c', -1))).toBe('c -d a -b e');
    expect(show(move(tasks, 'a', 1))).toBe('c -d a -b e');
    expect(move(tasks, 'a', -1)).toBe(tasks);
    expect(move(tasks, 'b', 1)).toBe(tasks);
    // Someone who does not see c moves a past e.
    expect(show(move(tasks, 'a', 1, ({ id }) => id !== 'c'))).toBe('c -d e a -b');
  });

  test('levels go no deeper than three, and never past a gap', () => {
    const tasks = make('a b -c --d');
    expect(show(shiftLevel(make('a b -c'), 'b', 1))).toBe('a -b --c');
    expect(shiftLevel(tasks, 'b', 1)).toBe(tasks);
    expect(shiftLevel(tasks, 'a', 1)).toBe(tasks);
    expect(show(shiftLevel(tasks, 'c', -1))).toBe('a b c -d');
  });

  test('what lies below a task goes with it, or moves up', () => {
    const tasks = make('a -b --c d');
    expect(show(remove(tasks, 'b'))).toBe('a d');
    expect(show(remove(tasks, 'b', true))).toBe('a -c d');
    expect(show(moveToList([...tasks, ...make('x', 'two')], 'b', 'two'))).toBe('a d x b -c');
  });

  test('done goes down, not done goes up, and a task that repeats comes back', () => {
    const tasks = make('a -b -c');
    const all = setDone(tasks, 'a', true, 'new');
    expect(show(all)).toBe('a* -b* -c*');
    expect(show(setDone(all, 'b', false, 'new'))).toBe('a -b -c*');
    const again: Task = { ...make('w')[0]!, due: '2027-01-31', repeat: 'monthly' };
    expect(setDone([again], 'w', true, 'new')).toEqual([
      { ...again, done: true },
      { ...again, id: 'new', due: '2027-02-28' },
    ]);
    // Ticked by mistake: the next one goes away again, unless somebody wrote in it.
    const twice = setDone([again], 'w', true, 'new');
    expect(setDone(twice, 'w', false, 'other')).toEqual([again]);
    const written = [twice[0]!, { ...twice[1]!, notes: 'Bring the key' }];
    expect(setDone(written, 'w', false, 'other')).toHaveLength(2);
    expect(nextDue('2028-02-29', 'yearly')).toBe('2029-02-28');
    expect(nextDue('2026-12-28', 'weekly')).toBe('2027-01-04');
  });

  test('pasted lines lose their dashes, numbers and boxes, and keep their levels', () => {
    expect(readLines('  1. One\n\n\t\t- [x] Two\r\n        * Three\nFour - five')).toEqual([
      { title: 'One', level: 0, done: false },
      { title: 'Two', level: 1, done: true },
      { title: 'Three', level: 2, done: false },
      { title: 'Four - five', level: 0, done: false },
    ]);
  });
});

test('a list goes with its tasks, and one undo brings both back', () => {
  const start: TodoState = {
    lists: [
      { id: 'one', name: 'One' },
      { id: 'two', name: 'Two' },
    ],
    tasks: [...make('a -b'), ...make('x', 'two')],
    past: [],
    future: [],
    typing: '',
    caret: null,
  };
  const renamed = reduce(start, { type: 'renameList', id: 'two', name: 'Three' });
  expect(renamed.lists.map(({ name }) => name)).toEqual(['One', 'Three']);
  expect(renamed.tasks).toEqual(start.tasks);
  const sorted = reduce(renamed, { type: 'sortLists', lists: renamed.lists.toReversed() });
  expect(sorted.lists.map(({ id }) => id)).toEqual(['two', 'one']);
  expect(reduce(sorted, { type: 'undo' }).lists).toEqual(renamed.lists);
  const removed = reduce(renamed, { type: 'removeList', id: 'one' });
  expect(removed.lists.map(({ id }) => id)).toEqual(['two']);
  expect(show(removed.tasks)).toBe('x');
  const back = reduce(removed, { type: 'undo' });
  expect(back.lists).toEqual(renamed.lists);
  expect(show(back.tasks)).toBe('a -b x');
  expect(reduce(back, { type: 'undo' }).lists).toEqual(start.lists);
});

test('letters in one task are one step to undo, and an empty task that goes leaves no step', () => {
  const start: TodoState = { lists: [], tasks: make('a b'), past: [], future: [], typing: '', caret: null };
  let state = start;
  for (const title of ['ax', 'axy']) state = reduce(state, { type: 'change', id: 'a', part: { title } });
  expect(state.past).toHaveLength(1);
  state = reduce(reduce(state, { type: 'stopTyping' }), { type: 'change', id: 'a', part: { title: 'axyz' } });
  expect(state.past).toHaveLength(2);
  state = reduce(state, { type: 'undo' });
  expect(state.tasks[0]?.title).toBe('axy');
  state = reduce(state, { type: 'redo' });
  expect(state.tasks[0]?.title).toBe('axyz');
  const steps = state.past.length;
  state = reduce(state, { type: 'split', id: 'b', at: 1, newId: 'n', part: {} });
  state = reduce(state, { type: 'remove', id: 'n' });
  expect(state.tasks.map(({ id }) => id)).toEqual(['a', 'b']);
  expect(state.past).toHaveLength(steps);
});
