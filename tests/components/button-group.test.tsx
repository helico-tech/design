import { Button, ButtonGroup, ButtonGroupText, IconButton } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const places = (): DOMRect[] => slots('button').map((button) => button.getBoundingClientRect());

describe.each(designs)('ButtonGroup in $id', (design) => {
  test('is a group with a name', async () => {
    const screen = await renderIn(
      design,
      <ButtonGroup label="Zoom" id="zoom">
        <Button>Smaller</Button>
        <ButtonGroupText>100%</ButtonGroupText>
        <Button>Larger</Button>
      </ButtonGroup>,
    );
    await expect.element(screen.getByRole('group', { name: 'Zoom' })).toHaveAttribute('id', 'zoom');
    expect(slot('button-group').hasAttribute('data-attached')).toBe(true);
    await expect.element(screen.getByText('100%')).toBeVisible();
  });

  test('passes on what the app gives, stands upright and apart', async () => {
    const [ref, words] = [vi.fn(), vi.fn()];
    await renderIn(
      design,
      <ButtonGroup
        ref={ref}
        label="Hour"
        orientation="vertical"
        attached={false}
        aria-describedby="help"
        data-test="yes"
      >
        <Button>Earlier</Button>
        <ButtonGroupText ref={words} id="now">
          07:10
        </ButtonGroupText>
        <Button>Later</Button>
      </ButtonGroup>,
    );
    const group = slot('button-group');
    expect(ref).toHaveBeenCalledWith(group);
    expect(words).toHaveBeenCalledWith(slot('button-group-text'));
    expect(slot('button-group-text').id).toBe('now');
    expect(group.dataset).toMatchObject({ orientation: 'vertical', test: 'yes' });
    expect(group.getAttribute('aria-describedby')).toBe('help');
    expect(group.hasAttribute('data-attached')).toBe(false);
    const [earlier, later] = places();
    expect(later!.top).toBeGreaterThanOrEqual(earlier!.bottom);
  });

  test('has a stop for each button, and shows a 0 but nothing for no words', async () => {
    const example = (words: React.ReactNode): React.ReactElement => (
      <ButtonGroup label="Zoom">
        <Button>Smaller</Button>
        <ButtonGroupText>{words}</ButtonGroupText>
        <Button>Larger</Button>
      </ButtonGroup>
    );
    const screen = await renderIn(design, example(0));
    expect(slot('button-group-text').textContent).toBe('0');
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Smaller' })).toHaveFocus();
    // No arrows, as in a toolbar.
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('button', { name: 'Smaller' })).toHaveFocus();
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Larger' })).toHaveFocus();
    await screen.unmount();
    await renderIn(design, example(null));
    expect(slots('button-group-text')).toHaveLength(0);
  });

  test('begins at the right in a language from right to left', async () => {
    await renderIn(
      design,
      <ButtonGroup label="Hour">
        <Button>Earlier</Button>
        <Button>Later</Button>
      </ButtonGroup>,
      { direction: 'rtl' },
    );
    const [earlier, later] = places();
    expect(later!.left).toBeLessThan(earlier!.left);
  });

  test.each([true, false])('stays inside the smallest phone with long words, attached: %s', async (attached) => {
    await page.viewport(320, 480);
    await renderIn(
      design,
      <ButtonGroup label="Überfahrt" attached={attached}>
        <Button>Überfahrt bearbeiten</Button>
        <Button>Überfahrt stornieren</Button>
        <IconButton variant="secondary" label="Drucken" icon={<svg viewBox="0 0 24 24" />} />
      </ButtonGroup>,
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    const [edit, cancel] = places();
    const print = slot('icon-button').getBoundingClientRect();
    expect(print.right).toBeLessThanOrEqual(320);
    // Joined buttons stay one shape. Others take a line of their own, with all of their words.
    if (attached) expect(cancel!.top).toBe(edit!.top);
    else
      for (const label of slots('button-label')) expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth + 1);
    // Never so small that nobody can press it.
    for (const { width } of places()) expect(width).toBeGreaterThan(60);
    expect(print.width).toBeGreaterThanOrEqual(16);
  });
});
