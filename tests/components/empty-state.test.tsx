import { Button, EmptyState } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot } from '../support/render';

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
});
