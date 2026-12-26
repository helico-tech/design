import { DesignProvider, Field, Label, Slider } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const boxOf = (name: string): DOMRect => slot(name).getBoundingClientRect();
const middleOf = (element: Element): { x: number; y: number } => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

/** Presses the handle, moves it by a part of the line for each entry, and lets go. */
function drag(thumb: HTMLElement, parts: readonly number[]): void {
  const start = middleOf(thumb);
  const length = boxOf('slider-control').width;
  const send = (target: EventTarget, type: string, x: number): boolean =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: type === 'pointermove' ? -1 : 0,
        buttons: type === 'pointerup' ? 0 : 1,
        clientX: x,
        clientY: start.y,
        pointerId: 1,
        pointerType: 'mouse',
      }),
    );
  send(thumb, 'pointerdown', start.x);
  for (const part of parts) send(document, 'pointermove', start.x + part * length);
  send(document, 'pointerup', start.x + (parts.at(-1) ?? 0) * length);
}

describe.each(designs)('Slider in $id', (design) => {
  test('moves with the keys, and stays between its ends', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Slider aria-label="Load" defaultValue={50} max={95} onValueChange={onValueChange} />,
    );
    await pressTab();
    const input = screen.getByRole('slider', { name: 'Load' });
    await expect.element(input).toHaveFocus();
    const steps: readonly (readonly [string, number])[] = [
      ['{ArrowRight}', 51],
      ['{ArrowUp}', 52],
      ['{ArrowLeft}', 51],
      ['{ArrowDown}', 50],
      ['{Shift>}{ArrowRight}{/Shift}', 60],
      ['{PageUp}', 70],
      ['{PageDown}', 60],
      ['{Home}', 0],
      ['{End}', 95],
    ];
    for (const [keys, value] of steps) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await userEvent.keyboard(keys);
      expect([keys, onValueChange.mock.lastCall]).toEqual([keys, [value]]);
    }
    onValueChange.mockClear();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('goes up with the arrow up when it stands, and takes steps of its own size', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ height: 160 }}>
        <Slider aria-label="Load" orientation="vertical" step={5} onValueChange={onValueChange} />
      </div>,
    );
    const input = screen.getByRole('slider', { name: 'Load' });
    await expect.element(input).toHaveAttribute('aria-orientation', 'vertical');
    const before = middleOf(slot('slider-thumb')).y;
    input.element().focus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(onValueChange.mock.calls).toEqual([[5], [10]]);
    expect(middleOf(slot('slider-thumb')).y).toBeLessThan(before);
  });

  test('names both handles of a range and turns around from right to left', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <DesignProvider design={design} direction="rtl">
        <Slider
          aria-label="Load"
          defaultValue={[20, 40]}
          onValueChange={onValueChange}
          unit="t"
          showValue
          marks={[{ value: 0, label: 'Empty' }, { value: 100 }]}
        />
      </DesignProvider>,
    );
    const start = screen.getByRole('slider', { name: 'Load, start' });
    await expect.element(start).toHaveAttribute('aria-valuetext', '20 t');
    await expect.element(screen.getByRole('slider', { name: 'Load, end' })).toBeVisible();
    start.element().focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onValueChange).toHaveBeenLastCalledWith([21, 40]);
    expect(slot('slider-value').textContent).toBe('21 – 40 t');
    const [first, second] = slots('slider-thumb').map((thumb) => middleOf(thumb).x);
    expect(first).toBeGreaterThan(second!);
  });

  test('says each step of a drag, and the end of it once', async () => {
    const [onValueChange, onValueCommitted] = [vi.fn(), vi.fn()];
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <Slider
          aria-label="Load"
          defaultValue={20}
          step={10}
          onValueChange={onValueChange}
          onValueCommitted={onValueCommitted}
        />
      </div>,
    );
    drag(slot('slider-thumb'), [0.1, 0.2, 0.3]);
    await expect.poll(() => onValueCommitted.mock.calls).toHaveLength(1);
    expect(onValueChange.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(onValueCommitted.mock.calls[0]).toEqual(onValueChange.mock.lastCall);
    expect(onValueCommitted.mock.calls[0]![0]).toBe(50);
  });

  test('takes a press on its line and the name of its field', async () => {
    const onValueCommitted = vi.fn();
    const screen = await renderIn(
      design,
      <Field label="Load">
        <Slider onValueCommitted={onValueCommitted} />
      </Field>,
    );
    await expect.element(screen.getByRole('slider', { name: 'Load' })).toBeVisible();
    await userEvent.click(slot('slider-control'));
    expect(onValueCommitted).toHaveBeenCalledOnce();
    expect(Math.abs(onValueCommitted.mock.calls[0]![0] - 50)).toBeLessThan(3);
  });

  test('keeps the value that the app gives it', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <Slider aria-label="Load" value={30} onValueChange={onValueChange} />);
    screen.getByRole('slider').element().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(31);
    await expect.element(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '30');
  });

  test('is in the form with one value or two, and goes back with it', async () => {
    const screen = await renderIn(
      design,
      <form>
        <Slider aria-label="Load" name="load" defaultValue={40} />
        <Slider aria-label="Depth" name="depth" defaultValue={[2, 8]} max={10} />
        <Slider aria-label="Crane" name="crane" defaultValue={1} disabled />
        <button type="reset">Reset</button>
      </form>,
    );
    const values = (): [string, FormDataEntryValue][] => [...new FormData(document.querySelector('form')!)];
    const start = [
      ['load', '40'],
      ['depth', '2'],
      ['depth', '8'],
    ];
    expect(values()).toEqual(start);
    for (const name of ['Load', 'Depth, end']) {
      screen.getByRole('slider', { name }).element().focus();
      // oxlint-disable-next-line no-await-in-loop -- One handle after the other.
      await userEvent.keyboard('{ArrowRight}');
    }
    expect(values()).toEqual([
      ['load', '41'],
      ['depth', '2'],
      ['depth', '9'],
    ]);
    await screen.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(values).toEqual(start);
  });

  test('takes the name and the click of a label, and tells that it is wrong', async () => {
    const ref = React.createRef<HTMLDivElement>();
    const load = (invalid: boolean): React.ReactElement => (
      <DesignProvider design={design}>
        <Label htmlFor="load">Load</Label>
        <Slider id="load" ref={ref} invalid={invalid} />
      </DesignProvider>
    );
    const screen = await renderIn(design, load(true));
    const input = screen.getByRole('slider', { name: 'Load' });
    await expect.element(input).toBeInvalid();
    await screen.getByText('Load').click();
    await expect.element(input).toHaveFocus();
    expect(ref.current).toBe(slot('slider'));
    await screen.rerender(<DesignProvider design={design}>{load(false)}</DesignProvider>);
    await expect.element(screen.getByRole('slider', { name: 'Load' })).not.toBeInvalid();
  });

  test('does nothing when it is disabled', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(design, <Slider aria-label="Load" disabled onValueChange={onValueChange} />);
    await expect.element(screen.getByRole('slider')).toBeDisabled();
    await userEvent.click(slot('slider-control'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('puts its marks under the handle and its value at the end', async () => {
    const marks = [{ value: 0, label: 'Empty' }, { value: 25 }, { value: 100, label: 'Full' }];
    const at = (value: number): React.ReactElement => (
      <DesignProvider design={design}>
        <div style={{ width: 320 }}>
          <Slider aria-label="Load" marks={marks} showValue unit="t" value={value} />
        </div>
      </DesignProvider>
    );
    const screen = await renderIn(design, at(0));
    const { width } = boxOf('slider-control');
    for (const [index, { value }] of marks.entries()) {
      // oxlint-disable-next-line no-await-in-loop -- One value after the other.
      await screen.rerender(at(value));
      const mark = slots('slider-mark')[index]!;
      const { left, right, x } = mark.getBoundingClientRect();
      // The place of a mark is where it begins; its name hangs around that place.
      const place = value === 0 ? left : value === 100 ? right : x + mark.getBoundingClientRect().width / 2;
      expect(Math.abs(place - middleOf(slot('slider-thumb')).x)).toBeLessThan(1.5);
      // A longer number does not push the line.
      expect(boxOf('slider-control').width).toBeCloseTo(width, 1);
    }
    expect(slot('slider-value').textContent).toBe('100 t');
    expect(boxOf('slider-value').left).toBeGreaterThanOrEqual(boxOf('slider-control').right);
    const slider = boxOf('slider');
    for (const label of slots('slider-mark-label')) {
      expect(label.getBoundingClientRect().left).toBeGreaterThanOrEqual(slider.left - 0.5);
      expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(slider.right + 0.5);
      expect(label.getBoundingClientRect().top).toBeGreaterThanOrEqual(middleOf(slot('slider-track')).y);
    }
  });

  test('puts marks beside a line that stands, and its value below', async () => {
    const marks = [{ value: 0, label: 'Empty' }, { value: 100 }];
    await renderIn(
      design,
      <div style={{ height: 160 }}>
        <Slider aria-label="Load" marks={marks} showValue orientation="vertical" />
      </div>,
    );
    const label = boxOf('slider-mark-label');
    expect(label.left).toBeGreaterThanOrEqual(boxOf('slider-track').right);
    expect(Math.abs(label.top + label.height / 2 - middleOf(slot('slider-thumb')).y)).toBeLessThan(1.5);
    expect(boxOf('slider-value').top).toBeGreaterThanOrEqual(boxOf('slider-control').bottom);
  });
});
