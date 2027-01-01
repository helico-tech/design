import { Button, SaveBar, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot } from '../support/render';

describe.each(designs)('SaveBar in $id', (design) => {
  test('keeps a refusal, ignores repeated saves, and disappears after the app clears dirty', async () => {
    await page.viewport(320, 600);
    let resolve: (value: boolean) => void = () => undefined;
    const save = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        }),
    );
    const reset = vi.fn();
    const view = (dirty: boolean): React.ReactElement => (
      <>
        <SaveBar dirty={dirty} onSave={save} onReset={reset} count={1}>
          <TextField aria-label="Name" />
        </SaveBar>
        <Button>After</Button>
      </>
    );
    const screen = await renderAgainIn(design, view(true), { direction: 'rtl', platform: 'other' });
    await screen.getByRole('textbox').click();
    await userEvent.keyboard('K{Control>}s{/Control}{Control>}s{/Control}');
    expect(save).toHaveBeenCalledOnce();
    resolve(false);
    await expect.element(screen.getByRole('alert')).toHaveTextContent('Changes were not saved');
    await screen.getByRole('button', { name: 'Discard changes' }).click();
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.getByRole('alert').query()).toBeNull();
    (screen.getByRole('button', { name: 'Save changes' }).element() as HTMLElement).focus();
    await screen.rerender(view(false));
    await expect.element(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(slot('save-bar').getBoundingClientRect().right).toBeLessThanOrEqual(320);
  });

  test.each([
    { placement: 'top', standalone: false },
    { placement: 'bottom', standalone: false },
    { placement: 'bottom', standalone: true },
  ] as const)(
    'docks at the $placement and reveals a field under two lines of actions on Tab (standalone: $standalone)',
    async ({ placement, standalone }) => {
      await page.viewport(320, 600);
      const fields = (
        <>
          <div style={{ height: 400 }} />
          <TextField aria-label="Before" />
          <TextField aria-label="Under the bar" />
          <div style={{ height: 400 }} />
        </>
      );
      const screen = await renderIn(
        design,
        <div data-testid="scroller" style={{ height: 230, overflow: 'auto' }}>
          {standalone ? fields : null}
          <SaveBar dirty placement={placement} onSave={() => undefined} onReset={() => undefined}>
            {standalone ? null : fields}
          </SaveBar>
        </div>,
        { strings: { unsavedChanges: 'This form has several important unsaved changes for the crossing.' } },
      );
      const port = screen.getByTestId('scroller').element() as HTMLElement;
      const field = screen.getByRole('textbox', { name: 'Under the bar' });
      const input = field.element();
      (screen.getByRole('textbox', { name: 'Before' }).element() as HTMLElement).focus({ preventScroll: true });
      const area = port.getBoundingClientRect();
      port.scrollTop += input.getBoundingClientRect().top - (placement === 'top' ? area.top + 6 : area.bottom - 34);
      const bar = slot('save-bar-actions');
      const box = bar.getBoundingClientRect();
      expect(port.scrollTop).toBeGreaterThan(0);
      expect(placement === 'top' ? box.top : box.bottom).toBeCloseTo(placement === 'top' ? area.top : area.bottom);
      expect(input.getBoundingClientRect().top).toBeLessThan(box.bottom);
      expect(input.getBoundingClientRect().bottom).toBeGreaterThan(box.top);
      expect(box.height).toBeGreaterThan(
        screen.getByRole('button', { name: 'Save changes' }).element().getBoundingClientRect().height + 12,
      );
      await pressTab();
      await expect.element(field).toHaveFocus();
      await expect
        .poll(() => {
          const current = input.getBoundingClientRect();
          const dock = bar.getBoundingClientRect();
          return (
            current.top >= area.top - 1 &&
            current.bottom <= area.bottom + 1 &&
            (placement === 'top' ? current.top >= dock.bottom - 1 : current.bottom <= dock.top + 1)
          );
        })
        .toBe(true);
    },
  );

  test('updates an existing live region, confirms a save and passes focus on', async () => {
    const view = (dirty: boolean, count: number): React.ReactElement => (
      <>
        <SaveBar dirty={dirty} count={count} onSave={() => undefined} />
        <Button>Next</Button>
      </>
    );
    const screen = await renderAgainIn(design, view(false, 0));
    const status = screen.getByRole('status').element();
    expect(status.textContent).toBe('');
    await screen.rerender(view(true, 2));
    expect(screen.getByRole('status').element()).toBe(status);
    await expect.element(screen.getByRole('status')).toHaveTextContent('Unsaved changes: 2');
    const save = screen.getByRole('button', { name: 'Save changes' });
    (save.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(save).toHaveAttribute('data-variant', 'primary');
    expect(status.textContent).toBe('Unsaved changes: 2');
    await screen.rerender(view(false, 0));
    expect(screen.getByRole('status').element()).toBe(status);
    expect(status.textContent).toBe('Saved');
    expect(slot('save-bar')).toHaveAttribute('data-complete', '');
    await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    await expect.poll(() => document.querySelector('[data-slot="save-bar-actions"]'), { timeout: 5000 }).toBeNull();
    expect(screen.getByRole('status').element()).toBe(status);
  });

  test('replaces the confirmation as soon as editing resumes', async () => {
    const view = (dirty: boolean): React.ReactElement => <SaveBar dirty={dirty} onSave={() => undefined} />;
    const screen = await renderAgainIn(design, view(true));
    await screen.getByRole('button', { name: 'Save changes' }).click();
    await screen.rerender(view(false));
    await expect.element(screen.getByRole('status')).toHaveTextContent('Saved');
    await screen.rerender(view(true));
    await expect.element(screen.getByRole('status')).toHaveTextContent('Unsaved changes');
    expect(slot('save-bar').hasAttribute('data-complete')).toBe(false);
  });

  test('asks the browser before leaving only when requested', async () => {
    const example = (guard: boolean): React.ReactElement => <SaveBar dirty guard={guard} onSave={() => undefined} />;
    const screen = await renderAgainIn(design, example(false));
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(true);
    await screen.rerender(example(true));
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(false);
  });
});
