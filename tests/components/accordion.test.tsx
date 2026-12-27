import { Accordion } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

const items = [
  { value: 'late', title: 'What if I am late?', content: 'Take the next one.' },
  { value: 'dog', title: 'My dog?', content: 'On deck 5.' },
  { value: 'bus', title: 'A bus?', content: 'Not today.', disabled: true },
];

describe.each(designs)('Accordion in $id', (design) => {
  test('closes one when another opens, or keeps several', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Accordion items={items} defaultValue={['late']} onValueChange={onValueChange} />,
    );
    await screen.getByRole('button', { name: 'My dog?' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith(['dog']);
    await screen.unmount();
    const several = await renderIn(
      design,
      <Accordion items={items} defaultValue={['late']} multiple onValueChange={onValueChange} />,
    );
    await several.getByRole('button', { name: 'My dog?' }).click();
    expect(onValueChange).toHaveBeenLastCalledWith(['late', 'dog']);
    expect(slots('accordion-item').map((item) => 'open' in item.dataset)).toEqual([true, true, false]);
    await expect.element(several.getByRole('button', { name: 'A bus?' })).toBeDisabled();
  });

  test('its titles are headings', async () => {
    const screen = await renderIn(design, <Accordion items={items} level={2} />);
    await expect.element(screen.getByRole('heading', { level: 2, name: 'My dog?' })).toBeVisible();
  });

  test('the keyboard opens and closes each of them', async () => {
    const screen = await renderIn(design, <Accordion items={items} />);
    await pressTab();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByText('Take the next one.')).toBeVisible();
    await pressTab();
    expect(document.activeElement!.textContent).toBe('My dog?');
    await userEvent.keyboard(' ');
    await expect.element(screen.getByText('On deck 5.')).toBeVisible();
    await expect.poll(() => isShown(screen.getByText('Take the next one.'))).toBe(false);
    await userEvent.keyboard(' ');
    await expect.poll(() => isShown(screen.getByText('On deck 5.'))).toBe(false);
  });

  test('follows its parent', async () => {
    const onValueChange = vi.fn();
    const list = (value: readonly string[]): React.ReactElement => (
      <Accordion items={items} value={value} onValueChange={onValueChange} />
    );
    const screen = await renderAgainIn(design, list(['late']));
    await screen.getByRole('button', { name: 'My dog?' }).click();
    expect(onValueChange.mock.calls).toEqual([[['dog']]]);
    await expect.element(screen.getByText('Take the next one.')).toBeVisible();
    await screen.rerender(list(['dog']));
    await expect.element(screen.getByText('On deck 5.')).toBeVisible();
    // An empty list closes them all, and does not give it back to the component.
    await screen.rerender(list([]));
    await expect.poll(() => isShown(screen.getByText('On deck 5.'))).toBe(false);
    await screen.getByRole('button', { name: 'My dog?' }).click();
    await expect.poll(() => isShown(screen.getByText('On deck 5.'))).toBe(false);
  });

  test('its props arrive, all of it can be off, and long words stay inside', async () => {
    const [ref, onValueChange] = [React.createRef<HTMLDivElement>(), vi.fn()];
    const word = 'Fahrplanabweichungsbenachrichtigungseinstellungen';
    const screen = await renderIn(
      design,
      <div style={{ width: 240 }}>
        <Accordion
          ref={ref}
          id="questions"
          aria-label="Questions"
          disabled
          defaultValue={['a']}
          onValueChange={onValueChange}
          items={[{ value: 'a', title: word, meta: 0, content: word }]}
        />
      </div>,
      { direction: 'rtl' },
    );
    expect(ref.current).toBe(slot('accordion'));
    expect(ref.current!.matches('#questions[aria-label="Questions"]')).toBe(true);
    expect(slot('collapsible-meta').textContent).toBe('0');
    expect(ref.current!.scrollWidth).toBeLessThanOrEqual(241);
    await screen.getByRole('button').click({ force: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
