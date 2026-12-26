import { DesignProvider, Select, Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, settleSize, slot, slots } from '../support/render';

const icon = <svg viewBox="0 0 24 24" />;

describe.each(designs)('Toolbar in $id', (design) => {
  test('is one stop for Tab, and the arrow keys move inside it', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Toolbar label="Crossing">
          <ToolbarButton icon={icon}>Edit</ToolbarButton>
          <ToolbarButton icon={icon} disabled onClick={onClick}>
            Move
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarGroup label="Danger">
            <ToolbarButton icon={icon} onClick={onClick}>
              Cancel
            </ToolbarButton>
          </ToolbarGroup>
        </Toolbar>
        <button type="button">After</button>
      </>,
    );
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Edit' })).toHaveFocus();
    // A disabled action can be reached, so that people learn that it exists.
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('button', { name: 'Move' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  test('goes the other way in a right-to-left page', async () => {
    const screen = await renderIn(
      design,
      <Toolbar label="Crossing">
        <ToolbarButton icon={icon}>Edit</ToolbarButton>
        <ToolbarButton icon={icon}>Move</ToolbarButton>
      </Toolbar>,
      { direction: 'rtl' },
    );
    const [edit, move] = slots('icon-button');
    expect(edit?.getBoundingClientRect().left).toBeGreaterThan(move?.getBoundingClientRect().left ?? 0);
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(screen.getByRole('button', { name: 'Move' })).toHaveFocus();
  });

  test('shows words or icons, with the same names', async () => {
    const actions = (
      <>
        <ToolbarButton icon={icon}>Edit</ToolbarButton>
        <ToolbarButton icon={icon} primary pressed>
          Follow
        </ToolbarButton>
      </>
    );
    const screen = await renderIn(
      design,
      <>
        <Toolbar label="Icons" display="icon">
          {actions}
        </Toolbar>
        <Toolbar label="Words" display="label">
          {actions}
        </Toolbar>
      </>,
    );
    // Each toolbar also has the button of its menu, which nobody sees until it is needed.
    expect(slots('icon-button').filter((button) => !button.matches('[data-overflow]'))).toHaveLength(2);
    expect(slots('button').map((button) => button.dataset['variant'])).toEqual(['secondary', 'primary']);
    for (const name of ['Icons', 'Words']) {
      const follow = screen.getByRole('toolbar', { name }).getByRole('button', { name: 'Follow' });
      // oxlint-disable-next-line no-await-in-loop -- Two checks, one after the other.
      await expect.element(follow).toHaveAttribute('aria-pressed', 'true');
    }
  });

  test.each(['icon', 'primaryLabel', 'label'] as const)(
    'the main action has its name, its place and its look when others show as %s',
    async (display) => {
      const screen = await renderIn(
        design,
        <Toolbar label="Crossing" display={display}>
          <ToolbarButton icon={icon}>Print</ToolbarButton>
          <ToolbarButton icon={icon} primary>
            Add crossing
          </ToolbarButton>
          <ToolbarButton icon={icon}>Copy</ToolbarButton>
        </Toolbar>,
      );
      const main = screen.getByRole('button', { name: 'Add crossing' });
      await expect.element(main).toHaveAttribute('data-variant', 'primary');
      await expect.element(main).toHaveAttribute('data-slot', display === 'icon' ? 'icon-button' : 'button');
      const other = screen.getByRole('button', { name: 'Print' });
      await expect.element(other).toHaveAttribute('data-slot', display === 'label' ? 'button' : 'icon-button');
      await expect.element(other).toHaveAttribute('data-variant', display === 'label' ? 'secondary' : 'ghost');
      await pressTab();
      await expect.element(other).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      await expect.element(main).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      await expect.element(screen.getByRole('button', { name: 'Copy' })).toHaveFocus();
    },
  );

  test('blocks an action that is still working', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <Toolbar label="Crossing" display="label">
        <ToolbarButton loading onClick={onClick}>
          Save
        </ToolbarButton>
      </Toolbar>,
    );
    await screen.getByRole('button', { name: /^Save/ }).click({ force: true });
    expect(onClick).not.toHaveBeenCalled();
    expect(slot('button').getAttribute('aria-busy')).toBe('true');
  });

  test.each(['ltr', 'rtl'] as const)(
    'puts what does not fit in a menu, the main action last, %s',
    async (direction) => {
      const onClick = vi.fn();
      const at = (width: number): React.ReactElement => (
        <DesignProvider design={design} direction={direction}>
          <div style={{ width }}>
            <Toolbar label="Crossing" display="label">
              <ToolbarButton onClick={() => onClick('Print')}>Print</ToolbarButton>
              <ToolbarGroup label="Follow">
                <ToolbarButton pressed onClick={() => onClick('Watch')}>
                  Watch
                </ToolbarButton>
                <ToolbarButton pressed={false}>Mute</ToolbarButton>
              </ToolbarGroup>
              <ToolbarSeparator />
              <ToolbarButton disabled>Copy</ToolbarButton>
              <ToolbarButton primary>Add</ToolbarButton>
            </Toolbar>
          </div>
        </DesignProvider>
      );
      const shown = (): (string | null)[] =>
        [...document.querySelectorAll('[data-slot="button"]:not([data-overflow])')].map((button) => button.textContent);
      const outside = (): number => {
        const root = slot('toolbar').getBoundingClientRect();
        return Math.max(
          ...[...slot('toolbar').children].map((child) => {
            const box = child.getBoundingClientRect();
            return box.width === 0 ? 0 : Math.max(root.left - box.left, box.right - root.right);
          }),
        );
      };
      const screen = await render(at(900));
      expect(shown()).toEqual(['Print', 'Watch', 'Mute', 'Copy', 'Add']);
      expect(screen.getByRole('button', { name: 'More actions' }).all()).toHaveLength(0);
      const widthOf = (name: string): number =>
        screen.getByRole('button', { name }).element().getBoundingClientRect().width;
      const all = slot('toolbar').getBoundingClientRect().width;
      const most = Math.ceil(all - widthOf('Copy') - 1);

      await screen.rerender(at(most));
      const more = screen.getByRole('button', { name: 'More actions' });
      await expect.element(more).toBeVisible();
      expect(shown()).toContain('Add');
      expect(shown()).not.toContain('Copy');
      expect(outside()).toBeLessThanOrEqual(1);

      await screen.rerender(at(Math.ceil(more.element().getBoundingClientRect().width)));
      await expect.poll(shown).toEqual([]);
      expect(outside()).toBeLessThanOrEqual(1);
      await more.click();
      await expect
        .element(screen.getByRole('menuitemcheckbox', { name: 'Watch' }))
        .toHaveAttribute('aria-checked', 'true');
      await expect.element(screen.getByRole('group', { name: 'Follow' })).toBeVisible();
      await expect.element(screen.getByRole('menuitem', { name: 'Copy' })).toHaveAttribute('aria-disabled', 'true');
      await screen.getByRole('menuitem', { name: 'Print' }).click();
      expect(onClick).toHaveBeenCalledExactlyOnceWith('Print');

      await screen.rerender(at(900));
      await expect.poll(shown).toEqual(['Print', 'Watch', 'Mute', 'Copy', 'Add']);
    },
  );

  test('its only action goes into the menu, and is never cut', async () => {
    const at = (width: number): React.ReactElement => (
      <DesignProvider design={design}>
        <div style={{ width }}>
          <Toolbar label="Crossing" display="label">
            <ToolbarButton>Copy to tomorrow</ToolbarButton>
          </Toolbar>
        </div>
      </DesignProvider>
    );
    const screen = await render(at(400));
    const button = screen.getByRole('button', { name: 'Copy to tomorrow' });
    const { width } = button.element().getBoundingClientRect();
    await screen.rerender(at(Math.floor(width) - 4));
    await screen.getByRole('button', { name: 'More actions' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'Copy to tomorrow' })).toBeVisible();
    expect(button.query()).toBeNull();
  });

  test('the focus goes with an action into the menu, and back out of it', async () => {
    const at = (width: number, names = ['Print', 'Copy to tomorrow', 'Assign a berth']): React.ReactElement => (
      <DesignProvider design={design}>
        <div style={{ width }}>
          <Toolbar label="Crossing" display="label">
            {names.map((name) => (
              <ToolbarButton key={name}>{name}</ToolbarButton>
            ))}
          </Toolbar>
        </div>
      </DesignProvider>
    );
    const screen = await render(at(900));
    const more = screen.getByRole('button', { name: 'More actions' });
    // Room for the first one and the menu.
    const little = screen.getByRole('button', { name: 'Print' }).element().getBoundingClientRect().width + 80;
    screen.getByRole('button', { name: 'Assign a berth' }).element().focus();
    await screen.rerender(at(little));
    await expect.element(more).toHaveFocus();
    await settleSize();
    await expect.element(more).toHaveFocus();
    // The arrow keys go on from there.
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(screen.getByRole('button', { name: 'Print' })).toHaveFocus();
    // An action that stays keeps the focus.
    await screen.rerender(at(little - 10));
    await settleSize();
    await expect.element(screen.getByRole('button', { name: 'Print' })).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    await expect.element(more).toHaveFocus();
    await screen.rerender(at(900));
    await expect.element(screen.getByRole('button', { name: 'Copy to tomorrow' })).toHaveFocus();
  });

  test('a choice in the menu that makes the menu go away does not lose the focus', async () => {
    function Views(): React.ReactElement {
      const [view, setView] = React.useState('Log');
      return (
        <div style={{ width: view === 'Log' ? 200 : 900 }}>
          <Toolbar label="Views" display="label">
            {['Plan', 'Log', 'Timeline of the day', 'Map of the harbour'].map((name) => (
              <ToolbarButton key={name} pressed={view === name} onClick={() => setView(name)}>
                {name}
              </ToolbarButton>
            ))}
          </Toolbar>
        </div>
      );
    }
    const screen = await renderIn(design, <Views />);
    await screen.getByRole('button', { name: 'More actions' }).click();
    await screen.getByRole('menuitemcheckbox', { name: 'Map of the harbour' }).click();
    await expect.element(screen.getByRole('button', { name: 'Map of the harbour' })).toBeVisible();
    await settle();
    expect(slot('toolbar').contains(document.activeElement), document.activeElement?.outerHTML).toBe(true);
  });

  test('an action in the menu does not keep a stop for the arrow keys, and a Select has one', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 180 }}>
        <Toolbar label="Crossing" display="label">
          <div style={{ width: 100 }}>
            <Select aria-label="Port" items={[{ value: 'a', label: 'Veldhaven' }]} defaultValue="a" />
          </div>
          <ToolbarButton>Print the timetable of today</ToolbarButton>
          <ToolbarButton>Copy the timetable of today</ToolbarButton>
        </Toolbar>
      </div>,
    );
    const port = screen.getByRole('combobox', { name: 'Port' });
    await pressTab();
    await expect.element(port).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(screen.getByRole('button', { name: 'More actions' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(port).toHaveFocus();
  });
});
