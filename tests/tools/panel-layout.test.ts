import { describe, expect, test } from 'vitest';
import {
  inOrder,
  type PanelPlace,
  placePanel,
  settleLayout,
  stepPanel,
} from '../../packages/ui/src/panel-grid/layout.ts';

const at = (id: string, column: number, row: number, width: number, height: number): PanelPlace => ({
  id,
  column,
  row,
  width,
  height,
});
const show = (layout: readonly PanelPlace[]): string[] =>
  layout.map(({ id, column, row, width, height }) => `${id} ${column},${row} ${width}x${height}`);
const board = [at('a', 0, 0, 6, 4), at('b', 6, 0, 6, 4), at('c', 0, 4, 4, 2)];

/** No two on each other, and none outside. */
function isRight(layout: readonly PanelPlace[]): boolean {
  const taken = new Set<string>();
  return layout.every(({ column, row, width, height }) => {
    for (let x = column; x < column + width; x += 1) {
      for (let y = row; y < row + height; y += 1) {
        if (x < 0 || x > 11 || y < 0 || taken.has(`${x} ${y}`)) return false;
        taken.add(`${x} ${y}`);
      }
    }
    return true;
  });
}

describe('a layout', () => {
  test('that is right stays as it is, in the order of the app', () => {
    expect(settleLayout(board, 12)).toEqual(board);
    expect(settleLayout(board.toReversed(), 12).map(({ id }) => id)).toEqual(['c', 'b', 'a']);
  });

  test('that is wrong becomes right', () => {
    const wrong = [at('a', 0, 0, 20, 0), at('b', 11, 0, 6, 2), at('c', -3, 9, 2, 2)];
    const right = settleLayout(wrong, 12);
    expect(show(right)).toEqual(['a 0,0 12x1', 'b 6,1 6x2', 'c 0,1 2x2']);
    expect(isRight(right)).toBe(true);
  });

  test('a panel that moves pushes others down', () => {
    expect(show(placePanel(board, 'c', { column: 6, row: 0 }, 12))).toEqual(['a 0,0 6x4', 'b 6,2 6x4', 'c 6,0 4x2']);
  });
});

describe('one step', () => {
  test('down goes past the next panel, however high that is', () => {
    expect(show(stepPanel(board, 'a', 'down', 12))).toEqual(['a 0,2 6x4', 'b 6,0 6x4', 'c 0,0 4x2']);
    expect(show(stepPanel(board, 'c', 'up', 12))).toEqual(['a 0,2 6x4', 'b 6,0 6x4', 'c 0,0 4x2']);
  });

  test('at the edge nothing changes, and it is the same list', () => {
    expect(stepPanel(board, 'a', 'left', 12)).toBe(board);
    expect(stepPanel(board, 'a', 'up', 12)).toBe(board);
    expect(stepPanel(board, 'b', 'wider', 12)).toBe(board);
    expect(stepPanel(board, 'c', 'down', 12)).toBe(board);
    expect(stepPanel([at('a', 0, 0, 1, 1)], 'a', 'narrower', 12)).toHaveLength(1);
    expect(stepPanel(board, 'nobody', 'up', 12)).toBe(board);
  });

  test('wider and lower', () => {
    expect(show(stepPanel(board, 'c', 'wider', 12))[2]).toBe('c 0,4 5x2');
    expect(show(stepPanel(board, 'a', 'lower', 12))).toEqual(['a 0,0 6x3', 'b 6,0 6x4', 'c 0,3 4x2']);
  });

  test('a thousand of them never break it', () => {
    const steps = ['down', 'left', 'lower', 'narrower', 'right', 'taller', 'up', 'wider'] as const;
    let layout: readonly PanelPlace[] = board;
    let state = 7;
    for (let count = 0; count < 1000; count += 1) {
      state = (state * 48_271) % 2_147_483_647;
      layout = stepPanel(layout, 'abc'[state % 3]!, steps[(state >> 4) % 8]!, 12);
      expect(isRight(layout)).toBe(true);
    }
  });
});

test('the order of reading goes by rows', () => {
  expect(inOrder([board[2]!, board[1]!, board[0]!]).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
});
