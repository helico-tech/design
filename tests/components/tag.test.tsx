import { ControlSizeProvider, Fieldset, Tag, TagGroup } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, pressTabBack, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

function Ports(): React.ReactElement {
  const [ports, setPorts] = React.useState(['Veldhaven', 'Sundholm', 'Kråkvik']);
  return (
    <TagGroup label="Ports">
      {ports.map((port) => (
        <Tag key={port} onRemove={() => setPorts((all) => all.filter((other) => other !== port))}>
          {port}
        </Tag>
      ))}
    </TagGroup>
  );
}

describe.each(designs)('Tag in $id', (design) => {
  test('the focus stays in the group while people remove tags', async () => {
    const screen = await renderIn(design, <Ports />);
    await screen.getByRole('button', { name: 'Remove Sundholm' }).click();
    await expect.element(screen.getByRole('button', { name: 'Remove Kråkvik' })).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await expect.element(screen.getByRole('button', { name: 'Remove Veldhaven' })).toHaveFocus();
    await userEvent.keyboard('{Backspace}');
    await expect.element(screen.getByRole('group', { name: 'Ports' })).toHaveFocus();
  });

  test('is a button that is on or off, and says so', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <Tag onClick={onClick} selected>
        Late
      </Tag>,
    );
    const button = screen.getByRole('button', { name: 'Late' });
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    await button.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  test('a disabled tag does nothing', async () => {
    const onRemove = vi.fn();
    const screen = await renderIn(
      design,
      <Tag onRemove={onRemove} disabled>
        Late
      </Tag>,
    );
    await expect.element(screen.getByRole('button', { name: 'Remove Late' })).toBeDisabled();
    expect(slot('tag').dataset['disabled']).toBe('');
  });

  test('a colour becomes the colours of that category', async () => {
    await renderIn(design, <Tag color="teal">Coast</Tag>);
    const read = (name: string): string => getComputedStyle(slot('tag')).getPropertyValue(name);
    expect(read('--ui-category-text')).not.toBe('');
    expect(read('--ui-category-text')).toBe(read('--ui-color-teal-text'));
  });

  test('the focus waits for a server, and stays where it is when the answer is no', async () => {
    let answer = (_yes: boolean): void => undefined;
    function Slow(): React.ReactElement {
      const [ports, setPorts] = React.useState(['Veldhaven', 'Sundholm', 'Kråkvik']);
      return (
        <TagGroup label="Ports">
          {ports.map((port) => (
            <Tag
              key={port}
              onRemove={() => {
                answer = (yes) => {
                  if (yes) setPorts((all) => all.filter((other) => other !== port));
                };
              }}
            >
              {port}
            </Tag>
          ))}
        </TagGroup>
      );
    }
    const screen = await renderIn(design, <Slow />);
    const cross = (name: string): ReturnType<typeof screen.getByRole> =>
      screen.getByRole('button', { name: `Remove ${name}` });
    await cross('Sundholm').click();
    answer(false);
    await settle();
    await expect.element(cross('Sundholm')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await settle();
    answer(true);
    await expect.element(cross('Kråkvik')).toHaveFocus();
  });

  test('the focus goes from cross to cross and from button to button, and past a tag that is off', async () => {
    function Filters(): React.ReactElement {
      const [on, setOn] = React.useState(['Coast', 'Night', 'Freight', 'Islands']);
      return (
        <TagGroup label="Filters">
          {on.map((name) => (
            <Tag
              key={name}
              onClick={() => undefined}
              onRemove={() => setOn((all) => all.filter((other) => other !== name))}
              disabled={name === 'Islands'}
            >
              {name}
            </Tag>
          ))}
        </TagGroup>
      );
    }
    const screen = await renderIn(design, <Filters />);
    await screen.getByRole('button', { name: 'Remove Coast' }).click();
    await expect.element(screen.getByRole('button', { name: 'Remove Night' })).toHaveFocus();
    await pressTabBack();
    await expect.element(screen.getByRole('button', { name: 'Night', exact: true })).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await expect.element(screen.getByRole('button', { name: 'Freight', exact: true })).toHaveFocus();
    // Nothing is left that can have it.
    await userEvent.keyboard('{Delete}');
    await expect.element(screen.getByRole('group', { name: 'Filters' })).toHaveFocus();
  });

  test('takes the focus from nobody when the app removes a tag by itself', async () => {
    const page = (ports: string[]): React.ReactElement => (
      <>
        <input aria-label="Search" />
        <TagGroup label="Ports">
          {ports.map((port) => (
            <Tag key={port} onRemove={() => undefined}>
              {port}
            </Tag>
          ))}
        </TagGroup>
      </>
    );
    const screen = await renderAgainIn(design, page(['Veldhaven', 'Sundholm']));
    await screen.getByRole('textbox').click();
    await screen.rerender(page(['Sundholm']));
    await settle();
    await expect.element(screen.getByRole('textbox')).toHaveFocus();
  });

  test('a key that people hold removes one tag, and the app can stop a key', async () => {
    const onRemove = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Tag onRemove={onRemove}>Veldhaven</Tag>
        <Tag onRemove={onRemove} onKeyDown={(event) => event.preventDefault()}>
          Sundholm
        </Tag>
      </>,
    );
    const press = (name: string, init: KeyboardEventInit): boolean =>
      screen
        .getByRole('button', { name: `Remove ${name}` })
        .element()
        .dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
    press('Veldhaven', { key: 'Backspace' });
    press('Veldhaven', { key: 'Backspace', repeat: true });
    press('Veldhaven', { key: 'x' });
    press('Sundholm', { key: 'Delete' });
    expect(onRemove).toHaveBeenCalledOnce();
  });

  test('Tab reaches the words that are a button and then the cross, and nothing of plain words', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <TagGroup label="Filters">
        <Tag>Plain</Tag>
        <Tag onClick={onClick} onRemove={() => undefined}>
          Coast
        </Tag>
      </TagGroup>,
    );
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Coast', exact: true })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(2);
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Remove Coast' })).toHaveFocus();
  });

  test('the app decides what is on', async () => {
    const tag = (selected?: boolean): React.ReactElement => (
      <Tag onClick={() => undefined} selected={selected}>
        Late
      </Tag>
    );
    const screen = await renderAgainIn(design, tag(false));
    const button = screen.getByRole('button', { name: 'Late' });
    await button.click();
    await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    await screen.rerender(tag(true));
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    expect(slot('tag').dataset['selected']).toBe('');
    // Without the prop it is a button that does something, and not one that is on or off.
    await screen.rerender(tag());
    await expect.element(button).not.toHaveAttribute('aria-pressed');
  });

  test('what the app says about a tag that is a button belongs to the button', async () => {
    const screen = await renderIn(
      design,
      <>
        <Tag onClick={() => undefined} aria-label="Late, 12 crossings" aria-describedby="hint" id="late">
          Late
        </Tag>
        <p id="hint">Press to filter</p>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Late, 12 crossings' });
    await expect.element(button).toHaveAccessibleDescription('Press to filter');
    expect(slot('tag').id).toBe('late');
    expect(slot('tag').getAttribute('aria-label')).toBeNull();
  });

  test('is off in a disabled fieldset, and in the size of its place', async () => {
    const onClick = vi.fn();
    await renderIn(
      design,
      <Fieldset legend="Filters" disabled>
        <ControlSizeProvider size="xs">
          <Tag onClick={onClick} onRemove={onClick}>
            Late
          </Tag>
        </ControlSizeProvider>
      </Fieldset>,
    );
    expect(slot('tag').dataset).toMatchObject({ disabled: '', size: 'sm' });
    expect([slot('tag-button'), slot('tag-remove')].map((one) => (one as HTMLButtonElement).disabled)).toEqual([
      true,
      true,
    ]);
  });

  test('cuts long words and never the cross', async () => {
    await renderIn(
      design,
      <div style={{ width: 160 }}>
        <TagGroup label="Ports">
          <Tag onRemove={() => undefined}>Fahrplanabweichungsbenachrichtigungseinstellungen</Tag>
        </TagGroup>
      </div>,
    );
    const group = slot('tag-group').getBoundingClientRect();
    const cross = slot('tag-remove').getBoundingClientRect();
    expect(cross.right).toBeLessThanOrEqual(group.right + 0.5);
    expect(cross.width).toBeGreaterThan(8);
    expect(cross.left).toBeGreaterThanOrEqual(slot('tag-label').getBoundingClientRect().right - 0.5);
  });

  test('the cross is large enough to hit, and makes the tag no higher', async () => {
    await renderIn(
      design,
      <>
        <Tag>Coast</Tag>
        <Tag onClick={() => undefined} onRemove={() => undefined}>
          Coast
        </Tag>
      </>,
    );
    const { width, height } = slot('tag-remove').getBoundingClientRect();
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    const [plain, both] = slots('tag').map((tag) => tag.getBoundingClientRect().height);
    expect(both).toBeCloseTo(plain!, 0);
  });

  test('the focus goes on when the whole group is gone', async () => {
    const ref = React.createRef<HTMLDivElement>();
    function Filters(): React.ReactElement {
      const [names, setNames] = React.useState(['Late', 'Tij']);
      const clear = (
        <button type="button" onClick={() => setNames([])}>
          Clear all
        </button>
      );
      return (
        <main tabIndex={-1}>
          {names.length > 0 ? (
            <TagGroup ref={ref} label="Filters">
              {names.map((name) => (
                <Tag key={name} onRemove={() => setNames(names.filter((other) => other !== name))}>
                  {name}
                </Tag>
              ))}
              {clear}
            </TagGroup>
          ) : null}
          <button type="button">First ship</button>
        </main>
      );
    }
    const screen = await renderAgainIn(design, <Filters />);
    expect(ref.current).toBe(slot('tag-group'));
    const press = async (name: string): Promise<void> => {
      (screen.getByRole('button', { name }).element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
    };
    await press('Remove Late');
    await expect.element(screen.getByRole('button', { name: 'Remove Tij' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('button', { name: 'First ship' })).toHaveFocus();
    await screen.rerender(<Filters key="again" />);
    await press('Clear all');
    await expect.element(screen.getByRole('button', { name: 'First ship' })).toHaveFocus();
  });
});
