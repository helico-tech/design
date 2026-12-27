import { Button, EmptyState } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot, slots } from '../support/render';

describe.each(designs)('EmptyState in $id', (design) => {
  test('offers to try again, before the other actions, and people hear that it failed', async () => {
    const onRetry = vi.fn();
    const screen = await renderIn(
      design,
      <EmptyState kind="error" title="No ships" onRetry={onRetry} actions={<Button>Help</Button>} />,
    );
    await expect.element(screen.getByRole('alert')).toBeVisible();
    await screen.getByRole('button', { name: 'Try again' }).click();
    expect(onRetry).toHaveBeenCalledOnce();
    expect(slot('empty-state-actions').textContent).toBe('Try againHelp');
  });

  test('its title is a heading only when the page asks for it', async () => {
    const screen = await renderAgainIn(design, <EmptyState title="No ships yet">Add one.</EmptyState>);
    expect(screen.getByRole('heading').elements()).toHaveLength(0);
    await screen.rerender(<EmptyState title="No ships yet" level={2} />);
    await expect.element(screen.getByRole('heading', { level: 2, name: 'No ships yet' })).toBeVisible();
  });

  test('each kind has a glyph of its own, and the app can give another or none', async () => {
    const screen = await renderAgainIn(
      design,
      <>
        {(['empty', 'no-results', 'error', 'no-access'] as const).map((kind) => (
          <EmptyState key={kind} kind={kind} title={kind} />
        ))}
      </>,
    );
    const icons = [...document.querySelectorAll('[data-slot="empty-state-icon"] [data-icon]')];
    expect(new Set(icons.map((icon) => icon.getAttribute('data-icon'))).size).toBe(4);
    await screen.rerender(<EmptyState title="No ships" icon={<svg data-testid="own" />} size="lg" />);
    expect(slot('empty-state-icon').querySelector('[data-icon]')).toBeNull();
    expect(slot('empty-state').dataset['size']).toBe('lg');
    expect(slot('empty-state').getAttribute('role')).toBeNull();
    await screen.rerender(<EmptyState title="No ships" icon={null} />);
    expect(slots('empty-state-icon')).toHaveLength(0);
    // No box without something in it, which would leave a gap.
    expect(slots('empty-state-actions')).toHaveLength(0);
    expect(slots('empty-state-description')).toHaveLength(0);
  });

  test('the keyboard tries again', async () => {
    const onRetry = vi.fn();
    await renderIn(design, <EmptyState title="Kein Schiff" onRetry={onRetry} />, { strings: { retry: 'Erneut' } });
    await pressTab();
    await userEvent.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledExactlyOnceWith();
    expect(slot('empty-state-actions').textContent).toBe('Erneut');
  });

  test('the focus goes to what comes in its place, but a finger does not open the keys of a phone', async () => {
    function Page(): React.ReactElement {
      const [works, setWorks] = React.useState(false);
      return (
        <main tabIndex={-1}>
          {works ? (
            <input aria-label="Search" />
          ) : (
            <EmptyState kind="error" title="No answer" onRetry={() => setWorks(true)} />
          )}
        </main>
      );
    }
    const screen = await renderAgainIn(design, <Page />);
    (screen.getByRole('button', { name: 'Try again' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('textbox', { name: 'Search' })).toHaveFocus();
    await screen.rerender(<Page key="again" />);
    await screen.getByRole('button', { name: 'Try again' }).click();
    await expect.element(screen.getByRole('main')).toHaveFocus();
  });
});
