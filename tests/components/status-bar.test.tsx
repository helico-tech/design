import { Menu, MenuItem, StatusBar, StatusBarItem } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slots } from '../support/render';

describe.each(designs)('StatusBar in $id', (design) => {
  test('has facts that are no buttons, and items that are', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <StatusBar
        start={<StatusBarItem>214 customers</StatusBarItem>}
        end={
          <>
            <StatusBarItem onClick={onClick}>Line 12</StatusBarItem>
            <Menu trigger={<StatusBarItem>English</StatusBarItem>}>
              <MenuItem>German</MenuItem>
            </Menu>
          </>
        }
      />,
    );
    await expect.element(screen.getByRole('group', { name: 'Status' })).toBeVisible();
    expect(slots('status-bar-item')[0]!.tagName).toBe('SPAN');
    await screen.getByRole('button', { name: 'Line 12' }).click();
    expect(onClick).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'English' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'German' })).toBeVisible();
  });
});
