import { Button, Collapsible } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

describe.each(designs)('Collapsible in $id', (design) => {
  test('opens and closes, and its action does neither', async () => {
    const [onOpenChange, onAdd] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <Collapsible title="Load" level={3} actions={<Button onClick={onAdd}>Add</Button>} onOpenChange={onOpenChange}>
        512 people
      </Collapsible>,
    );
    // The heading is called "Load", and not "Load Add".
    await expect.element(screen.getByRole('heading', { level: 3, name: 'Load', exact: true })).toBeVisible();
    await screen.getByRole('button', { name: 'Add' }).click();
    expect(onAdd).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalled();
    const trigger = screen.getByRole('button', { name: 'Load' });
    await trigger.click();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect.element(screen.getByText('512 people')).toBeVisible();
    await trigger.click();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await expect.element(screen.getByText('512 people')).not.toBeVisible();
  });

  test('the browser can find words in a closed one, and it takes no room', async () => {
    await renderIn(design, <Collapsible title="Load">512 people</Collapsible>);
    expect(slot('collapsible-panel').getBoundingClientRect().height).toBe(0);
    if ('onbeforematch' in window) {
      expect(slot('collapsible-panel').getAttribute('hidden')).toBe('until-found');
      expect(getComputedStyle(slot('collapsible-panel')).contentVisibility).toBe('hidden');
    }
  });
});
