import { Button, Dialog, Form, InlineEdit, Menu, MenuItem } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

type Props = Partial<React.ComponentProps<typeof InlineEdit>>;
/** An app that takes every text. */
function Name({ value: start = 'report.pdf', onCommit, ...props }: Props): React.ReactElement {
  const [value, setValue] = React.useState(start);
  return (
    <InlineEdit
      label="Name"
      {...props}
      value={value}
      onCommit={async (next) => {
        const answer = await onCommit?.(next);
        if (!answer) setValue(next);
        return answer;
      }}
    />
  );
}
const words = (): HTMLElement => slot('inline-edit-value');
const field = (): HTMLInputElement => page.getByRole('textbox', { name: 'Name' }).element() as HTMLInputElement;
const isEditing = (): boolean => slots('inline-edit-value').length === 0;
const selected = (): string => field().value.slice(field().selectionStart!, field().selectionEnd!);

describe.each(designs)('InlineEdit in $id', (design) => {
  test('starts with a press, and Enter saves', async () => {
    const onCommit = vi.fn();
    await renderIn(design, <Name onCommit={onCommit} />);
    const button = page.getByRole('button', { name: 'report.pdf' });
    await expect.element(button).toHaveAccessibleDescription('Edit Name');
    await button.click();
    expect(document.activeElement).toBe(field());
    expect(selected()).toBe('report.pdf');
    await userEvent.keyboard('notes.txt{Enter}');
    await expect.poll(isEditing).toBe(false);
    expect(words().textContent).toBe('notes.txt');
    expect(onCommit.mock.calls).toEqual([['notes.txt']]);
    await expect.poll(() => document.activeElement).toBe(words());
  });

  test('starts with Enter and with F2, selects a part, and Escape gives up', async () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    await renderIn(
      design,
      <Dialog title="File" defaultOpen onOpenChange={onOpenChange}>
        <Name onCommit={onCommit} onCancel={onCancel} selectRange={(name) => [0, name.lastIndexOf('.')]} />
      </Dialog>,
    );
    const giveUp = async (key: string): Promise<void> => {
      words().focus();
      await userEvent.keyboard(key);
      expect(selected()).toBe('report');
      await userEvent.keyboard('x');
      expect(field().value).toBe('x.pdf');
      await userEvent.keyboard('{Escape}');
      await expect.poll(isEditing).toBe(false);
      expect(words().textContent).toBe('report.pdf');
      expect(document.activeElement).toBe(words());
    };
    await giveUp('{Enter}');
    await giveUp('{F2}');
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onCommit).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('saves when people leave it, and asks nothing when nothing changed', async () => {
    const onCommit = vi.fn();
    await renderIn(
      design,
      <>
        <Name onCommit={onCommit} />
        <Button>Next</Button>
      </>,
    );
    await userEvent.click(words());
    await pressTab();
    await expect.poll(isEditing).toBe(false);
    expect(onCommit).not.toHaveBeenCalled();
    await userEvent.click(words());
    await userEvent.keyboard('new');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(isEditing).toBe(false);
    expect(onCommit.mock.calls).toEqual([['new']]);
    // The focus stays where people went.
    expect(document.activeElement?.textContent).not.toBe('new');
  });

  test('waits for a promise, one at a time, and a refusal keeps the words', async () => {
    const answers: { resolve: (why?: string) => void; reject: (error: Error) => void }[] = [];
    const onCommit = vi.fn(
      () => new Promise<string | undefined>((resolve, reject) => void answers.push({ resolve, reject })),
    );
    await renderIn(
      design,
      <>
        <Name onCommit={onCommit} />
        <Button>Next</Button>
      </>,
    );
    await userEvent.click(words());
    await userEvent.keyboard('new{Enter}{Enter}x{Escape}');
    await expect.poll(() => slots('inline-edit-spinner').length).toBe(1);
    expect(field().value).toBe('new');
    expect(field().readOnly).toBe(true);
    await pressTab();
    expect(onCommit).toHaveBeenCalledTimes(1);
    answers[0]!.resolve('There is one already');
    await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('There is one already');
    await expect.element(page.getByRole('textbox')).toBeInvalid();
    expect(field().value).toBe('new');

    field().focus();
    await userEvent.keyboard('{End}er');
    expect(slots('inline-edit-error')).toHaveLength(0);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => answers.length).toBe(2);
    answers[1]!.reject(new Error('503'));
    await expect.poll(() => slot('inline-edit-error').textContent).toBe('Could not save this');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => answers.length).toBe(3);
    answers[2]!.resolve();
    await expect.poll(isEditing).toBe(false);
    expect(words().textContent).toBe('newer');
    await expect.poll(() => document.activeElement).toBe(words());
  });

  test('says what is wrong before it saves', async () => {
    const onCommit = vi.fn();
    await renderIn(
      design,
      <Name onCommit={onCommit} placeholder="No name" validate={(name) => (name === 'no' ? 'Not this' : null)} />,
    );
    await userEvent.click(words());
    await userEvent.keyboard('no{Enter}');
    await expect.poll(() => slot('inline-edit-error').textContent).toBe('Not this');
    await userEvent.fill(field(), '');
    await userEvent.keyboard('{Enter}');
    await expect.poll(isEditing).toBe(false);
    expect([words().textContent, 'empty' in words().dataset]).toEqual(['No name', true]);
    expect(onCommit.mock.calls).toEqual([['']]);
  });

  test('takes more lines, and saves them with Ctrl and Enter', async () => {
    await renderIn(design, <Name multiline value="one" />);
    await userEvent.click(words());
    await userEvent.keyboard('{End}{Enter}two{Control>}{Enter}{/Control}');
    await expect.poll(isEditing).toBe(false);
    expect(words().textContent).toBe('one\ntwo');
    expect(words().getBoundingClientRect().height).toBeGreaterThan(30);
  });

  test('can leave a press to the row around it, or have a button of its own', async () => {
    await renderIn(
      design,
      <>
        <Name trigger="keys" />
        <Name label="Other" value="plain words" trigger="button" />
      </>,
    );
    await userEvent.click(slots('inline-edit-value')[0]!);
    await settle();
    expect(slots('inline-edit-value')).toHaveLength(2);
    await userEvent.dblClick(slots('inline-edit-value')[0]!);
    expect(document.activeElement).toBe(field());
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => document.activeElement).toBe(slots('inline-edit-value')[0]);
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(field());
    await userEvent.keyboard('{Escape}');
    const button = page.getByRole('button', { name: 'Edit Other' });
    await button.click();
    await expect.element(page.getByRole('textbox', { name: 'Other' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(button).toHaveFocus();
  });

  test('also starts from a menu, and the menu does not take the focus back', async () => {
    const onEditingChange = vi.fn();
    function File(): React.ReactElement {
      const [editing, setEditing] = React.useState(false);
      return (
        <>
          <Name
            trigger="keys"
            editing={editing}
            onEditingChange={(next) => {
              onEditingChange(next);
              setEditing(next);
            }}
          />
          <Menu trigger={<Button>Actions</Button>}>
            <MenuItem onClick={() => setEditing(true)}>Rename</MenuItem>
          </Menu>
        </>
      );
    }
    await renderIn(design, <File />);
    await page.getByRole('button', { name: 'Actions' }).click();
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await expect.poll(() => slots('menu-popup').length).toBe(0);
    await settle(100);
    expect(document.activeElement).toBe(field());
    await userEvent.keyboard('new{Enter}');
    await expect.poll(isEditing).toBe(false);
    expect(words().textContent).toBe('new');
    expect(onEditingChange.mock.calls).toEqual([[false]]);
  });

  test('keeps out of a form around it, and does nothing when it is disabled', async () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
    await renderIn(
      design,
      <Form onSubmit={onSubmit}>
        <Name />
        <Name label="Off" disabled value="off" />
      </Form>,
    );
    await userEvent.click(slots('inline-edit-value')[0]!);
    await userEvent.keyboard('a{Enter}');
    await expect.poll(() => slots('inline-edit-value').length).toBe(2);
    expect(onSubmit).not.toHaveBeenCalled();
    await expect.element(page.getByRole('button', { name: 'off' })).toBeDisabled();
  });

  test('stays inside a phone, from right to left', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <Name value={'a'.repeat(90)} />
        <Name label="Other" trigger="button" value={'b'.repeat(90)} />
      </div>,
      { direction: 'rtl' },
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    await userEvent.click(slots('inline-edit-value')[0]!);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });

  test('a late answer does not close an editor that was opened after it', async () => {
    const answers: (() => void)[] = [];
    let edit: (editing: boolean) => void = () => undefined;
    function Controlled(): React.ReactElement {
      const [editing, setEditing] = React.useState(true);
      React.useEffect(() => {
        edit = setEditing;
      }, []);
      return (
        <InlineEdit
          label="Name"
          value="report.pdf"
          editing={editing}
          onEditingChange={setEditing}
          onCommit={() => new Promise<void>((resolve) => void answers.push(resolve))}
        />
      );
    }
    await renderIn(design, <Controlled />);
    await userEvent.keyboard('first{Enter}');
    await expect.poll(() => answers.length).toBe(1);
    edit(false);
    await expect.poll(isEditing).toBe(false);
    edit(true);
    await expect.poll(isEditing).toBe(true);
    await userEvent.keyboard('second');
    answers[0]!();
    await settle();
    expect(field().value).toBe('second');
    expect(document.activeElement).toBe(field());
  });
});
