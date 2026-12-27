import { Fieldset, Form, MenuItem, SplitButton } from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot, slots } from '../support/render';

const copy = <MenuItem>Save as a copy</MenuItem>;
/** The two halves. */
const halves = (): HTMLElement[] => [slot('button'), slot('icon-button')];

describe.each(designs)('SplitButton in $id', (design) => {
  test('does the usual thing at once, and has the others in a menu', async () => {
    const [onSave, onCopy] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <SplitButton onClick={onSave} items={<MenuItem onClick={onCopy}>Save as a copy</MenuItem>} size="sm">
        Save
      </SplitButton>,
    );
    await screen.getByRole('button', { name: 'Save' }).click();
    expect(onSave).toHaveBeenCalledTimes(1);
    await screen.getByRole('button', { name: 'More options' }).click();
    await page.getByRole('menuitem', { name: 'Save as a copy' }).click();
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  test('has the menu wait while the action goes on', async () => {
    const screen = await renderIn(
      design,
      <SplitButton loading items={<MenuItem>Save as a copy</MenuItem>}>
        Save
      </SplitButton>,
    );
    await expect.element(screen.getByRole('button', { name: 'More options' })).toBeDisabled();
  });

  test('passes on what the app gives: the look to both halves, the rest to the one with the words', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <SplitButton
        ref={ref}
        id="save"
        data-test="yes"
        aria-describedby="help"
        variant="primary"
        tone="danger"
        size="lg"
        menuLabel="Other ways to cancel"
        icon={<svg viewBox="0 0 24 24" />}
        items={copy}
      >
        Cancel crossing
      </SplitButton>,
    );
    const [main, more] = halves();
    expect(ref).toHaveBeenCalledWith(main);
    expect([main!.id, main!.dataset['test'], main!.getAttribute('aria-describedby')]).toEqual(['save', 'yes', 'help']);
    expect(slots('button-icon')).toHaveLength(1);
    for (const half of [main!, more!])
      expect(half.dataset).toMatchObject({ variant: 'primary', tone: 'danger', size: 'lg' });
    expect(more!.getAttribute('aria-label')).toBe('Other ways to cancel');
    expect(slot('split-button').dataset).toMatchObject({ variant: 'primary', tone: 'danger' });
  });

  test('is two stops for the keyboard, and gives the focus back to the arrow', async () => {
    const [onSave, onCopy] = [vi.fn(), vi.fn()];
    await renderIn(
      design,
      <SplitButton onClick={onSave} items={<MenuItem onClick={onCopy}>Save as a copy</MenuItem>}>
        Save
      </SplitButton>,
    );
    const [main, more] = halves();
    await pressTab();
    expect(document.activeElement).toBe(main);
    await userEvent.keyboard('{Enter}');
    expect(onSave).toHaveBeenCalledTimes(1);
    await pressTab();
    expect(document.activeElement).toBe(more);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(page.getByRole('menuitem', { name: 'Save as a copy' })).toHaveFocus();
    expect(more!.hasAttribute('data-popup-open')).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => slots('menu').length).toBe(0);
    expect(onCopy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(more);
  });

  test('is off as a whole, by itself and in a fieldset that is off', async () => {
    const [onSave, example] = [
      vi.fn(),
      (disabled: boolean) => (
        <SplitButton disabled={disabled} onClick={onSave} items={copy}>
          Save
        </SplitButton>
      ),
    ];
    const alone = await renderIn(design, example(true));
    const off = (): void => {
      for (const half of halves()) {
        expect(half.matches(':disabled, [aria-disabled="true"]')).toBe(true);
        half.click();
      }
      expect(onSave).not.toHaveBeenCalled();
      expect(slots('menu')).toHaveLength(0);
    };
    off();
    await alone.unmount();
    await renderIn(
      design,
      <Fieldset legend="Ship" disabled>
        {example(false)}
      </Fieldset>,
    );
    off();
  });

  test('sends a form with the words, and never with the arrow', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    await renderIn(
      design,
      <Form onSubmit={onSubmit}>
        <SplitButton type="submit" items={copy}>
          Save
        </SplitButton>
      </Form>,
    );
    const [main, more] = halves();
    await userEvent.click(more!);
    await expect.poll(() => slots('menu').length).toBe(1);
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('menu').length).toBe(0);
    await userEvent.click(main!);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  test.each(['ltr', 'rtl'] as const)('stays inside the smallest phone with long words, %s', async (direction) => {
    await page.viewport(320, 480);
    await renderIn(
      design,
      <SplitButton items={<MenuItem>Donaudampfschifffahrtsgesellschaftskapitänsmütze</MenuItem>}>
        Überfahrtsgenehmigungsverlängerung jetzt beantragen
      </SplitButton>,
      { direction },
    );
    const [main, more] = halves().map((half) => half.getBoundingClientRect());
    for (const { left, right } of [main!, more!]) expect([left >= 0, right <= 320]).toEqual([true, true]);
    expect(Math.sign(more!.left - main!.left)).toBe(direction === 'ltr' ? 1 : -1);
    expect(Math.abs(more!.top - main!.top)).toBeLessThan(2);
    await userEvent.click(slot('icon-button'));
    await expect.poll(() => slots('menu').length).toBe(1);
    const menu = slot('menu').getBoundingClientRect();
    expect([menu.left >= 0, menu.right <= 320]).toEqual([true, true]);
  });
});
