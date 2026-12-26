import { Button, Checkbox, IconButton, Item, ItemGroup, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, slot } from '../support/render';

/** What people press in the middle of an element, whatever lies over it. */
const press = (element: Element): void => {
  const { left, top, width, height } = element.getBoundingClientRect();
  (document.elementFromPoint(left + width / 2, top + height / 2) as HTMLElement).click();
};

describe.each(designs)('Item in $id', (design) => {
  test('is one button as a whole, and the controls in it keep working', async () => {
    const [onClick, onDone, onDelete] = [vi.fn(), vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <ItemGroup title="Today">
        <Item
          title="Oil"
          description="Main engine"
          media={<Checkbox aria-label="Done: Oil" onCheckedChange={onDone} />}
          meta="Friday"
          actions={<IconButton label="Delete" icon={<svg />} onClick={onDelete} />}
          onClick={onClick}
        />
      </ItemGroup>,
    );
    await screen.getByRole('checkbox', { name: 'Done: Oil' }).click();
    expect(onDone).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'Delete' }).click();
    expect(onDelete).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
    press(screen.getByText('Friday').element());
    press(screen.getByText('Main engine').element());
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  test('goes through its controls with Tab in the order that people read', async () => {
    const screen = await renderIn(
      design,
      <ItemGroup aria-label="Tasks">
        <Item
          title="Oil"
          media={<Checkbox aria-label="Done" />}
          actions={<IconButton label="Delete" icon={<svg />} />}
          href="#oil"
        />
        <Item title="Water" />
      </ItemGroup>,
    );
    await pressTab();
    await expect.element(screen.getByRole('checkbox', { name: 'Done' })).toHaveFocus();
    await pressTab();
    await expect.element(screen.getByRole('link', { name: 'Oil' })).toHaveFocus();
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Delete' })).toHaveFocus();
    // The other row has nothing to press.
    expect(document.querySelectorAll('[data-slot="item-link"]')).toHaveLength(1);
  });

  test('names each list once, also one level deeper', async () => {
    const screen = await renderIn(
      design,
      <ItemGroup title="Today" variant="outline" size="lg">
        <Item title="Oil">
          <ItemGroup aria-label="Steps of Oil">
            <Item title={<TextField aria-label="Step" appearance="plain" defaultValue="Drain" />} />
          </ItemGroup>
        </Item>
      </ItemGroup>,
    );
    await expect.element(screen.getByRole('list', { name: 'Today' })).toBeVisible();
    const steps = screen.getByRole('list', { name: 'Steps of Oil' });
    await expect.element(steps.getByRole('textbox', { name: 'Step' })).toHaveValue('Drain');
    expect(document.querySelectorAll('[aria-label="Steps of Oil"]')).toHaveLength(1);
    // What is one level deeper looks as what is around it.
    const inner = steps.element().closest<HTMLElement>('[data-slot="item-group"]')!;
    expect(inner.dataset).toMatchObject({ variant: 'outline', size: 'lg' });
  });

  test('says which one is chosen, and a disabled one leads nowhere and does nothing', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <ItemGroup title="Harbours">
        <Item title="Sundholm" href="#sundholm" selected />
        <Item title="Kråkvik" href="#krakvik" />
        <Item title="Oosterbaai" href="#oosterbaai" disabled />
        <Item title="Veldhaven" onClick={onClick} disabled />
      </ItemGroup>,
    );
    await expect.element(screen.getByRole('link', { name: 'Sundholm' })).toHaveAttribute('aria-current', 'true');
    await expect.element(screen.getByRole('link', { name: 'Kråkvik' })).not.toHaveAttribute('aria-current');
    const closed = screen.getByRole('link', { name: 'Oosterbaai' });
    await expect.element(closed).toHaveAttribute('aria-disabled', 'true');
    press(closed.element());
    expect(location.hash).toBe('');
    const off = screen.getByRole('button', { name: 'Veldhaven' });
    await expect.element(off).toBeDisabled();
    press(off.element());
    expect(onClick).not.toHaveBeenCalled();
  });

  test('wraps long words and keeps the facts and the buttons inside', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <ItemGroup title="Messages">
        <Item
          title="Fahrplanabweichungsbenachrichtigungseinstellungen wurden geändert"
          meta="Yesterday"
          actions={<Button size="sm">Open</Button>}
        />
      </ItemGroup>,
    );
    const row = slot('item-row').getBoundingClientRect();
    expect(row.right).toBeLessThanOrEqual(320);
    for (const part of ['item-title', 'item-meta', 'item-actions'])
      expect(slot(part).getBoundingClientRect().right).toBeLessThanOrEqual(row.right);
    expect(slot('item-title').getBoundingClientRect().right).toBeLessThanOrEqual(
      slot('item-meta').getBoundingClientRect().left,
    );
    expect(slot('item-title').scrollWidth).toBeLessThanOrEqual(slot('item-title').clientWidth);
  });
});
