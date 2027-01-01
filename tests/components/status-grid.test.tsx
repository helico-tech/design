import { type StatusCell, StatusGrid } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { cutWords } from '../support/fit';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const cells: StatusCell[] = Array.from({ length: 12 }, (_, index) => ({
  id: String(index),
  label: `Engine ${index}`,
  status: index === 5 ? 'failed' : 'ok',
  detail: index === 5 ? 'since noon' : undefined,
}));
const focused = (): string | null | undefined => document.activeElement?.getAttribute('aria-label');
/** The line that people see below the blocks: the one of a block, or how many there are of each. */
const line = (): string =>
  [...document.querySelectorAll('[data-slot="status-grid-foot"] [data-slot="status-icon"]')]
    .filter((words) => words.checkVisibility({ visibilityProperty: true }))
    .map(({ textContent }) => textContent)
    .join('|');

describe.each(designs)('StatusGrid in $id', (design) => {
  test('is one stop, and the arrows go through the blocks', async () => {
    const choose = vi.fn();
    await renderIn(
      design,
      <>
        <StatusGrid label="Engines" groups={[{ id: 'all', cells }]} selected="4" onSelect={choose} />
        <input aria-label="After" />
      </>,
    );
    await pressTab();
    expect(focused()).toBe('Engine 4, OK');
    const height = slot('status-grid').offsetHeight;
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('Engine 5, Failed, since noon');
    expect(line()).toBe('Engine 5 · Failed · since noon');
    expect(slot('status-grid').offsetHeight).toBe(height);
    await userEvent.keyboard('{Enter}{End}');
    expect(choose).toHaveBeenCalledExactlyOnceWith('5');
    expect(document.activeElement).toBe(slots('status-grid-cell').at(-1));
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(slots('status-grid-cell').at(-1));
    await userEvent.keyboard('{Home}{ArrowLeft}');
    expect(focused()).toBe('Engine 0, OK');
    await pressTab();
    expect(focused()).toBe('After');
    // Nobody is in it now, so it says again how many there are.
    expect(line()).toBe('1 Failed|11 OK');
  });

  test('focus goes to the next cell if the activated cell disappears', async () => {
    const grid = (left: readonly StatusCell[]) => (
      <StatusGrid label="Engines" groups={[{ id: 'all', cells: left }]} onSelect={remove} />
    );
    const remove = vi.fn();
    const screen = await renderAgainIn(design, grid(cells.slice(0, 3)));
    await pressTab();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(remove).toHaveBeenCalledExactlyOnceWith('1');
    await screen.rerender(grid([cells[0]!, cells[2]!]));
    await expect.poll(focused).toBe('Engine 2, OK');
  });

  test('what is wrong has a sign and is counted, the worst first', async () => {
    const all: StatusCell[] = [
      { id: 'x', label: 'Engine x', status: 'off' },
      ...cells,
      { id: 'y', label: 'Engine y', status: 'late' },
    ];
    await renderIn(design, <StatusGrid label="Engines" groups={[{ id: 'all', cells: all }]} />, { locale: 'en-GB' });
    expect(slots('status-grid-sign')).toHaveLength(3);
    expect(slots('status-grid-cell').filter(({ dataset }) => dataset['tone'] === 'success')).toHaveLength(11);
    expect(line()).toMatch(/^1 Failed\|1 Late\|1 [^|]+\|11 OK$/);
  });

  test('up and down stay in the column, also in the next group, and the arrows follow what people see', async () => {
    const groups = [
      { id: 'one', title: 'Halvard', cells: cells.slice(0, 6) },
      { id: 'two', title: 'Ines', cells: cells.slice(6) },
    ];
    const grid = (
      // Four in a row, whatever the size of a block is.
      <div style={{ width: 130 }}>
        <style>{'[data-slot="status-grid-cell"] { inline-size: 30px; block-size: 30px; }'}</style>
        <StatusGrid label="Engines" groups={groups} />
      </div>
    );
    const screen = await renderAgainIn(design, grid);
    const tops = slots('status-grid-cell').map((cell) => cell.getBoundingClientRect().top);
    const first = tops.filter((top) => top === tops[0]).length;
    await pressTab();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(focused()).toContain(`Engine ${first + 1}`);
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toContain('Engine 7');
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(focused()).toContain('Engine 1,');
    expect([...document.querySelectorAll('ul')].map((list) => list.getAttribute('aria-label'))).toEqual([
      'Halvard',
      'Ines',
    ]);
    await screen.unmount();
    await renderIn(design, grid, { direction: 'rtl' });
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toContain('Engine 1,');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toContain('Engine 0,');
  });

  test('small groups stand beside each other, and the counts go below all of them', async () => {
    const groups = ['Halvard', 'Ines', 'Runa'].map((title, index) => ({
      id: title,
      title,
      cells: cells.slice(index * 4, index * 4 + 4),
    }));
    const grid = (width: number): React.ReactElement => (
      <div style={{ width }}>
        <style>{'[data-slot="status-grid-cell"] { inline-size: 24px; block-size: 24px; }'}</style>
        <StatusGrid label="Engines" groups={groups} />
      </div>
    );
    const screen = await renderAgainIn(design, grid(900));
    const tops = (): number[] => slots('status-grid-group').map((group) => group.getBoundingClientRect().top);
    expect(new Set(tops()).size).toBe(1);
    const lowest = Math.max(...slots('status-grid-group').map((group) => group.getBoundingClientRect().bottom));
    expect(slot('status-grid-foot').getBoundingClientRect().top).toBeGreaterThanOrEqual(lowest);
    expect(slot('status-grid-foot').offsetWidth).toBe(900);
    // To the right goes on in the next group, as people see them.
    slots('status-grid-cell')[3]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toContain('Engine 4,');
    await screen.unmount();
    await renderIn(design, grid(150));
    expect(new Set(tops()).size).toBe(3);
  });

  test('the pointer reads a block and presses it, and then the line is free again', async () => {
    const choose = vi.fn();
    await renderIn(
      design,
      <>
        <StatusGrid label="Engines" size="lg" groups={[{ id: 'all', cells }]} selected={null} onSelect={choose} />
        <style>{'[data-slot="status-grid-cell"] { inline-size: 30px; block-size: 30px; }'}</style>
      </>,
    );
    const cell = slots('status-grid-cell')[5]!;
    await userEvent.hover(cell);
    expect(line()).toBe('Engine 5 · Failed · since noon');
    // People who hear the page still have all words of the block, and not both lines.
    expect(slot('status-grid-summary').getAttribute('aria-hidden')).toBe('true');
    await userEvent.click(cell);
    expect(choose).toHaveBeenCalledExactlyOnceWith('5');
    expect(cell.getAttribute('aria-pressed')).toBe('false');
    await commands.movePointerAway();
    expect(line()).toBe('1 Failed|11 OK');
    expect(slot('status-grid-summary').hasAttribute('aria-hidden')).toBe(false);
    // The keys go on from the block that people pressed.
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('Engine 6, OK');
    expect(line()).toBe('Engine 6 · OK');
    // The pointer reads another one, and the line comes back to the keys after it.
    await userEvent.hover(slots('status-grid-cell')[1]!);
    expect(line()).toBe('Engine 1 · OK');
    await commands.movePointerAway();
    expect(line()).toBe('Engine 6 · OK');
  });

  test('a finger that leaves leaves the words', async () => {
    await renderIn(design, <StatusGrid label="Engines" groups={[{ id: 'all', cells }]} />);
    const touch = { pointerType: 'touch', bubbles: true };
    slots('status-grid-cell')[5]!.dispatchEvent(new PointerEvent('pointerover', touch));
    slot('status-grid').dispatchEvent(new PointerEvent('pointerout', { ...touch, relatedTarget: document.body }));
    await expect.poll(line).toBe('Engine 5 · Failed · since noon');
  });

  test('on a phone nothing is cut, and nothing moves when the words of a block are long', async () => {
    const german: StatusCell[] = [
      {
        id: 'a',
        label: 'Schiffsantriebsüberwachungsanlage',
        status: 'failed',
        detail: 'seit gestern Nachmittag gestört',
      },
      { id: 'b', label: 'Heck', status: 'ok' },
    ];
    await renderIn(
      design,
      <div style={{ width: 200 }}>
        <StatusGrid
          label="Anlagen"
          groups={[{ id: 'all', title: 'Schiffsantriebsüberwachungsanlagenverzeichnis', cells: german }]}
        />
      </div>,
    );
    const { offsetHeight } = slot('status-grid');
    expect(cutWords(slot('status-grid').parentElement!)).toEqual([]);
    for (const cell of slots('status-grid-cell')) {
      cell.focus();
      // oxlint-disable-next-line no-await-in-loop -- The keys are in one place at a time.
      await userEvent.keyboard('{Shift}');
      expect(slot('status-grid').offsetHeight).toBe(offsetHeight);
      expect(cutWords(slot('status-grid').parentElement!)).toEqual([]);
    }
  });

  test('every other prop arrives, and an app that takes a key keeps it', async () => {
    const [ref, onKeyDown, onBlur, onPointerLeave] = [
      vi.fn(),
      vi.fn((event: React.KeyboardEvent) => event.preventDefault()),
      vi.fn(),
      vi.fn(),
    ];
    const grid = (all: readonly StatusCell[]): React.ReactElement => (
      <StatusGrid
        ref={ref}
        id="engines"
        aria-label="All engines"
        label="Engines"
        size="sm"
        groups={[{ id: 'all', cells: all }]}
        selected="3"
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        onPointerLeave={onPointerLeave}
      />
    );
    const screen = await renderAgainIn(design, grid(cells));
    const root = slot('status-grid');
    expect(ref).toHaveBeenCalledWith(root);
    expect([root.id, root.getAttribute('aria-label'), root.dataset['size']]).toEqual(['engines', 'All engines', 'sm']);
    expect(slots('status-grid-cell').findIndex(({ dataset }) => dataset['selected'] === '')).toBe(3);
    expect(slots('status-grid-cell')[0]!.getAttribute('role')).toBe('img');
    await pressTab();
    await userEvent.keyboard('{ArrowRight}');
    expect(onKeyDown).toHaveBeenCalled();
    expect(focused()).toContain('Engine 3');
    (document.activeElement as HTMLElement).blur();
    expect(onBlur).toHaveBeenCalledOnce();
    await userEvent.hover(slots('status-grid-cell')[0]!.closest('ul')!);
    await commands.movePointerAway();
    expect(onPointerLeave).toHaveBeenCalled();
    // The block where people were is gone, and the keyboard still comes in.
    await screen.rerender(grid(cells.slice(5)));
    expect(slots('status-grid-cell').map(({ tabIndex }) => tabIndex)).toEqual([0, -1, -1, -1, -1, -1, -1]);
  });

  test('without blocks it says so', async () => {
    await renderIn(design, <StatusGrid label="Engines" groups={[{ id: 'all', cells: [] }]} />);
    expect(slot('status-grid').textContent).toBe('No data');
  });

  test('only a grid with something open is a row of switches', async () => {
    const press = (): void => undefined;
    await renderIn(design, <StatusGrid label="Engines" groups={[{ id: 'all', cells }]} onSelect={press} />);
    expect(slots('status-grid-cell').some((cell) => cell.hasAttribute('aria-pressed'))).toBe(false);
  });
});
