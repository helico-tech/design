import { Button, type ChoiceOption, Field, Form, SegmentedControl } from '@helico-tech/ui';
import { createRef, useLayoutEffect, useRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settleSize, slot, slots } from '../support/render';

const periods = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'year', label: 'Year', disabled: true },
  { value: 'month', label: 'A whole month' },
] as const satisfies readonly ChoiceOption[];

/** Gets its real width just after what is in it was measured, as next to parts that find out how much room they have. */
function LateWidth({ children }: { children: React.ReactNode }): React.ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Before the browser draws, and so before a `ResizeObserver` says anything.
    const frame = requestAnimationFrame(() => ref.current?.style.setProperty('inline-size', '400px'));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div ref={ref} style={{ inlineSize: 160 }}>
      {children}
    </div>
  );
}

/** How far the thumb is from the chosen segment, at the edge where it is worst. */
const distance = (): number => {
  const thumb = slot('segmented-control-thumb').getBoundingClientRect();
  const segment = document.querySelector('[data-slot="segment"][data-checked]')!.getBoundingClientRect();
  return Math.max(Math.abs(thumb.left - segment.left), Math.abs(thumb.right - segment.right));
};

describe.each(designs)('SegmentedControl in $id', (design) => {
  test('chooses with the arrow keys, over a disabled one and around the ends', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <SegmentedControl aria-label="Period" items={periods} onValueChange={onValueChange} />,
    );
    await pressTab();
    await expect.element(screen.getByRole('radio', { name: 'Day' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{ArrowLeft}');
    expect(onValueChange.mock.calls).toEqual([['week'], ['month'], ['day'], ['month']]);
    await expect.element(screen.getByRole('radio', { name: 'A whole month' })).toBeChecked();
    await expect.poll(distance).toBeLessThan(1);
  });

  test('follows the arrow keys from right to left, and its thumb lies under the choice', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <SegmentedControl aria-label="Period" items={periods} onValueChange={onValueChange} />, {
      direction: 'rtl',
    });
    expect(distance()).toBeLessThan(1);
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onValueChange).toHaveBeenLastCalledWith('week');
    await expect.poll(distance).toBeLessThan(1);
  });

  test('keeps its thumb under the choice when the page or the options change', async () => {
    const at = (width: number, items: readonly ChoiceOption[]) => (
      <div style={{ inlineSize: width }}>
        <SegmentedControl aria-label="Period" items={items} defaultValue="week" fullWidth />
      </div>
    );
    const screen = await renderIn(design, at(320, periods));
    expect(distance()).toBeLessThan(1);
    await screen.rerender(at(500, periods));
    await settleSize();
    expect(distance()).toBeLessThan(1);
    // The same one is on, and of the same size, but in another place.
    await screen.rerender(at(500, periods.toReversed()));
    await expect.poll(distance).toBeLessThan(1);
    await expect.element(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
  });

  test('keeps its thumb under the choice when the font comes just after the first measurement', async () => {
    const LateFont = () => {
      // After every effect of this drawing, and before the browser says for the first time which size things have.
      useLayoutEffect(() => {
        queueMicrotask(() => slot('segmented-control').style.setProperty('letter-spacing', '4px'));
      }, []);
      return <SegmentedControl aria-label="Period" items={periods} />;
    };
    await renderIn(design, <LateFont />);
    await expect.poll(distance).toBeLessThan(1);
  });

  test('puts its thumb under the choice when its room changes in the moment that it appears', async () => {
    await renderIn(
      design,
      <LateWidth>
        <SegmentedControl aria-label="Period" items={periods} defaultValue="month" fullWidth />
      </LateWidth>,
    );
    await settleSize();
    expect(distance()).toBeLessThan(1);
  });

  test('always has one on: the first that can be, and never none', async () => {
    const onValueChange = vi.fn();
    const at = (items: readonly ChoiceOption[]) => (
      <SegmentedControl aria-label="Period" items={items} onValueChange={onValueChange} />
    );
    const screen = await renderIn(design, at([{ value: 'hour', label: 'Hour', disabled: true }, ...periods]));
    const day = screen.getByRole('radio', { name: 'Day' });
    await expect.element(day).toBeChecked();
    await day.click();
    await userEvent.keyboard(' ');
    await expect.element(day).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
    // The one that was on went away.
    await screen.rerender(at(periods.slice(1)));
    await expect.element(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
    await expect.poll(distance).toBeLessThan(1);
  });

  test('keeps the value of a parent that says no', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <SegmentedControl aria-label="Period" items={periods} value="day" onValueChange={onValueChange} />,
    );
    await screen.getByRole('radio', { name: 'Week' }).click();
    expect(onValueChange.mock.calls).toEqual([['week']]);
    await expect.element(screen.getByRole('radio', { name: 'Day' })).toBeChecked();
    expect(distance()).toBeLessThan(1);
  });

  test('that is read-only or disabled does not change', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <SegmentedControl aria-label="Fixed" readOnly items={periods} onValueChange={onValueChange} />
        <SegmentedControl aria-label="Off" disabled items={periods} onValueChange={onValueChange} />
      </>,
    );
    const inside = (name: string) => screen.getByRole('radiogroup', { name });
    await inside('Fixed').getByRole('radio', { name: 'Week' }).click();
    await inside('Off').getByRole('radio', { name: 'Week' }).click({ force: true });
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(inside('Fixed').getByRole('radio', { name: 'Day' })).toBeChecked();
  });

  test('gets its name from a field, sends its value and goes back to the first on reset', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field label="Opens with" name="period" description="For one visit">
          <SegmentedControl items={periods} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Undo</Button>
      </Form>,
    );
    const group = screen.getByRole('radiogroup', { name: 'Opens with' });
    await expect.element(group).toHaveAccessibleDescription('For one visit');
    await group.getByRole('radio', { name: 'Week' }).click();
    await screen.getByRole('button', { name: 'Send' }).click();
    expect(onFormSubmit).toHaveBeenLastCalledWith({ period: 'week' });
    await screen.getByRole('button', { name: 'Undo' }).click();
    await expect.element(group.getByRole('radio', { name: 'Day' })).toBeChecked();
    await expect.poll(distance).toBeLessThan(1);
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
    expect(ids).toEqual([...new Set(ids)]);
  });

  test('has names for icons, words when asked, and passes on a ref', async () => {
    const ref = createRef<HTMLDivElement>();
    const items = [
      { value: 'list', label: 'List', icon: <svg /> },
      { value: 'map', label: 'Map', icon: <svg /> },
    ];
    const screen = await renderIn(design, <SegmentedControl ref={ref} aria-label="View" items={items} />);
    expect(ref.current).toBe(slot('segmented-control'));
    await expect.element(screen.getByRole('radio', { name: 'Map' })).toBeVisible();
    expect(slots('segment-label')).toHaveLength(0);
    await screen.rerender(<SegmentedControl aria-label="View" items={items} showLabels />);
    expect(slots('segment-label').map((label) => label.textContent)).toEqual(['List', 'Map']);
  });
});
