import { Field, TextArea, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settle, slot, slots } from '../support/render';

describe.each(designs)('TextArea in $id', (design) => {
  test('grows with its text up to a limit, and counts', async () => {
    const screen = await renderIn(
      design,
      <TextArea aria-label="Note" minRows={2} maxRows={4} showCount maxLength={200} />,
    );
    const area = screen.getByRole('textbox', { name: 'Note' });
    // Only the lines: each design has its own room above and below them.
    const height = (): number => {
      const { paddingTop, paddingBottom } = getComputedStyle(area.element());
      return (
        area.element().getBoundingClientRect().height - Number.parseFloat(paddingTop) - Number.parseFloat(paddingBottom)
      );
    };
    const heights = [height()];
    for (const text of ['1\n2\n3', '1\n2\n3\n4\n5\n6']) {
      // oxlint-disable-next-line no-await-in-loop -- One text after the other.
      await userEvent.fill(area, text);
      heights.push(height());
    }
    const line = heights[0]! / 2;
    expect(heights.map((one) => Math.round(one / line))).toEqual([2, 3, 4]);
    await expect.element(area).toHaveAccessibleDescription('11 of 200 characters');
  });

  test('scrolls only when it has more lines than it may show', async () => {
    const screen = await renderIn(design, <TextArea aria-label="Note" minRows={2} maxRows={4} />);
    const area = screen.getByRole('textbox', { name: 'Note' });
    const hidden = (): number => area.element().scrollHeight - area.element().clientHeight;
    await userEvent.fill(area, '1\n2\n3\n4');
    expect(hidden()).toBeLessThanOrEqual(1);
    await userEvent.fill(area, '1\n2\n3\n4\n5\n6');
    expect(hidden()).toBeGreaterThan(10);
  });

  test('makes a line with Enter, and does not send the form', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <TextArea aria-label="Note" onValueChange={onValueChange} />
        <button type="submit">Send</button>
      </form>,
    );
    await screen.getByRole('textbox').click();
    await userEvent.keyboard('one{Enter}two');
    await expect.element(screen.getByRole('textbox')).toHaveValue('one\ntwo');
    expect(onValueChange).toHaveBeenLastCalledWith('one\ntwo');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('gives the form its text, and a reset makes it small and its count right again', async () => {
    const screen = await renderIn(
      design,
      <form>
        <TextArea aria-label="Note" name="note" defaultValue="ab" minRows={1} showCount />
        <button type="reset">Undo</button>
      </form>,
    );
    const area = screen.getByRole('textbox', { name: 'Note' });
    const height = (): number => area.element().getBoundingClientRect().height;
    const before = height();
    await userEvent.fill(area, '1\n2\n3');
    expect(new FormData(document.querySelector('form')!).get('note')).toMatch(/^1\r?\n2\r?\n3$/);
    expect(height()).toBeGreaterThan(before);
    await screen.getByText('Undo').click();
    await expect.element(area).toHaveValue('ab');
    await expect.element(area).toHaveAccessibleDescription('Characters: 2');
    expect(height()).toBe(before);
  });

  test('shows only what the parent gives it when it is controlled', async () => {
    function Upper(): React.ReactElement {
      const [value, setValue] = React.useState('A');
      return (
        <TextArea aria-label="Note" value={value} onValueChange={(next) => setValue(next.toUpperCase())} showCount />
      );
    }
    const screen = await renderIn(design, <Upper />);
    const area = screen.getByRole('textbox').element() as HTMLTextAreaElement;
    await userEvent.click(area);
    area.setSelectionRange(1, 1);
    await userEvent.keyboard('bc');
    await expect.element(screen.getByRole('textbox')).toHaveValue('ABC');
    await expect.element(screen.getByRole('textbox')).toHaveAccessibleDescription('Characters: 3');
  });

  test('stops at `maxLength`', async () => {
    const screen = await renderIn(design, <TextArea aria-label="Note" maxLength={3} showCount />);
    await screen.getByRole('textbox').click();
    await userEvent.keyboard('abcdef');
    await expect.element(screen.getByRole('textbox')).toHaveValue('abc');
    expect(slot('text-area-count').firstElementChild?.textContent).toBe('3 / 3');
  });

  test('has the name, the help and the error of its field', async () => {
    const screen = await renderIn(
      design,
      <>
        <Field label="Report" description="The harbour office reads it." required>
          <TextArea showCount maxLength={200} />
        </Field>
        <Field label="Reason" error="Say why.">
          <TextArea />
        </Field>
      </>,
    );
    const report = screen.getByRole('textbox', { name: 'Report' });
    await expect.element(report).toBeRequired();
    await expect.element(report).toHaveAccessibleDescription(/The harbour office reads it\./);
    await expect.element(report).toHaveAccessibleDescription(/0 of 200 characters/);
    const reason = screen.getByRole('textbox', { name: 'Reason' });
    await expect.element(reason).toBeInvalid();
    await expect.element(reason).toHaveAccessibleDescription('Say why.');
  });

  test('takes the focus from a press beside its text', async () => {
    const screen = await renderIn(design, <TextArea aria-label="Note" defaultValue="Crane" showCount />);
    await userEvent.click(slot('text-area-count'));
    const area = screen.getByRole('textbox').element() as HTMLTextAreaElement;
    expect(document.activeElement).toBe(area);
    expect(area.selectionStart).toBe(5);
  });

  test('cannot be changed while read-only or disabled', async () => {
    const screen = await renderIn(
      design,
      <>
        <TextArea aria-label="Read" readOnly defaultValue="Fixed" />
        <TextArea aria-label="Off" disabled defaultValue="Fixed" />
      </>,
    );
    await screen.getByRole('textbox', { name: 'Read' }).click();
    await userEvent.keyboard('x');
    await settle();
    await expect.element(screen.getByRole('textbox', { name: 'Read' })).toHaveValue('Fixed');
    await expect.element(screen.getByRole('textbox', { name: 'Off' })).toBeDisabled();
  });

  test('keeps its height and has a corner to drag without `autoGrow`', async () => {
    const screen = await renderIn(design, <TextArea aria-label="Note" autoGrow={false} minRows={2} />);
    const area = screen.getByRole('textbox');
    const before = area.element().getBoundingClientRect().height;
    await userEvent.fill(area, '1\n2\n3\n4\n5\n6');
    expect(area.element().getBoundingClientRect().height).toBe(before);
    expect(getComputedStyle(area.element()).resize).toMatch(/vertical|block/);
  });

  test.each(['form', 'cell', 'chip', 'plain'] as const)('starts its text level with a text field: %s', async (look) => {
    await renderIn(
      design,
      <div style={{ display: 'flex', alignItems: 'start', width: 600 }}>
        <TextField aria-label="Ship" appearance={look} />
        <TextArea aria-label="Note" appearance={look} />
      </div>,
    );
    expect(slots('field-frame').map((frame) => frame.dataset['appearance'])).toEqual([look, look]);
    if (design.id === 'plain') return;
    const [field, area] = [slot('text-field-input'), slot('text-area-input')];
    const [fieldBox, areaBox] = [field.getBoundingClientRect(), area.getBoundingClientRect()];
    const style = getComputedStyle(area);
    const firstLine = areaBox.top + Number.parseFloat(style.paddingTop) + Number.parseFloat(style.lineHeight) / 2;
    const fieldPadding = Number.parseFloat(getComputedStyle(field).paddingBottom);
    expect(Math.abs(firstLine - (fieldBox.top + (fieldBox.height - fieldPadding) / 2))).toBeLessThanOrEqual(1.5);
  });
});
