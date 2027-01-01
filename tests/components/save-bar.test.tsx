import { Button, SaveBar, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, slot } from '../support/render';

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

  test('asks the browser before leaving only when requested', async () => {
    const example = (guard: boolean): React.ReactElement => <SaveBar dirty guard={guard} onSave={() => undefined} />;
    const screen = await renderAgainIn(design, example(false));
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(true);
    await screen.rerender(example(true));
    expect(window.dispatchEvent(new Event('beforeunload', { cancelable: true }))).toBe(false);
  });
});
