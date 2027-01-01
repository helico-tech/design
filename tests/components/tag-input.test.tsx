import { Button, Dialog, Field, Form, TagInput } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pasteText } from '../support/paste';
import { pressTab, renderIn, settle, slot, slots } from '../support/render';

const labels = [
  { value: 'u', label: 'Urgent' },
  { value: 'c', label: 'Customs' },
  { value: 'r', label: 'Reefer' },
];
const mail = (tag: string): string | null => (tag.includes('@') ? null : 'no address');
const input = (): HTMLInputElement => slot('combobox-input') as HTMLInputElement;
const tags = (): (string | null)[] => slots('combobox-chip-label').map((label) => label.textContent);
const said = (): string | null => document.querySelector('output')!.textContent;
const entries = (): unknown[] => new FormData(document.querySelector('form')!).getAll('tags');

describe.each(designs)('TagInput in $id', (design) => {
  test('makes a tag with Enter, with a comma and when people leave it', async () => {
    const onValueChange = vi.fn();
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
    const screen = await renderIn(
      design,
      <form onSubmit={onSubmit}>
        <TagInput aria-label="Tags" name="tags" onValueChange={onValueChange} />
        <Button type="submit">Send</Button>
      </form>,
    );
    input().focus();
    await userEvent.keyboard('one{Enter}two words ,three');
    await expect.poll(tags).toEqual(['one', 'two words']);
    expect(input().value).toBe('three');
    expect(onSubmit).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(tags).toEqual(['one', 'two words', 'three']);
    await expect.poll(() => onSubmit.mock.calls.length).toBe(1);
    expect(entries()).toEqual(['one', 'two words', 'three']);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      ['one'],
      ['one', 'two words'],
      ['one', 'two words', 'three'],
    ]);
    expect(said()).toBe('Added: three');
    // Enter without a text is for the form.
    input().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => onSubmit.mock.calls.length).toBe(2);
  });

  test('splits a pasted list at commas, semicolons and lines', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <TagInput aria-label="Tags" onValueChange={onValueChange} />);
    input().focus();
    await userEvent.keyboard('a');
    pasteText('b, c;d\r\ne\n\n  f  g ,');
    await expect.poll(tags).toEqual(['ab', 'c', 'd', 'e', 'f g']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(input().value).toBe('');
  });

  test('keeps a wrong one, says why, and no form goes out with it', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Report goes to" name="tags">
          <TagInput validate={mail} />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    input().focus();
    pasteText('a@b.example, sundholm, c@d.example, kai');
    await expect.poll(tags).toEqual(['a@b.example', 'sundholm', 'c@d.example', 'kai']);
    expect(slots('combobox-chip').map((chip) => 'invalid' in chip.dataset)).toEqual([false, true, false, true]);
    await expect.element(screen.getByText('sundholm, kai: no address')).toBeVisible();
    expect(said()).toContain('sundholm: no address');
    const field = screen.getByRole('combobox', { name: 'Report goes to' });
    await expect.element(field).toBeInvalid();
    await expect.element(field).toHaveAccessibleDescription(/no address/);

    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => document.activeElement).toBe(input());
    expect(onFormSubmit).not.toHaveBeenCalled();
    // The field says it now, and not twice.
    await expect.poll(() => slot('field-error').textContent).toBe('sundholm, kai: no address');
    expect('visuallyHidden' in slot('tag-input-message').dataset).toBe(true);

    await screen.getByRole('button', { name: 'Remove sundholm' }).click();
    await screen.getByRole('button', { name: 'Remove kai' }).click();
    await expect.poll(() => slots('tag-input-message').length).toBe(0);
    await expect.element(field).not.toBeInvalid();
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
    expect(onFormSubmit.mock.calls[0]![0]).toEqual({ tags: ['a@b.example', 'c@d.example'] });
  });

  test('marks the last tag with the first Backspace, and takes it away with the second', async () => {
    await renderIn(design, <TagInput aria-label="Tags" defaultValue={['one', 'two']} />);
    input().focus();
    await userEvent.keyboard('x{Backspace}');
    expect(tags()).toEqual(['one', 'two']);
    await userEvent.keyboard('{Backspace}');
    await expect.poll(() => 'marked' in slots('combobox-chip')[1]!.dataset).toBe(true);
    expect(said()).toBe('two: press Backspace again to remove it');
    expect(document.activeElement).toBe(input());
    // Another key means that they do not want it.
    await userEvent.keyboard('x{Backspace}');
    await expect.poll(() => document.querySelector('[data-marked]')).toBeNull();
    await userEvent.keyboard('{Backspace}{Backspace}');
    await expect.poll(tags).toEqual(['one']);
    expect(said()).toBe('Removed: two');
    // Who holds the key down empties the text and no more.
    await userEvent.keyboard('abc');
    await userEvent.keyboard('{Backspace>9/}');
    await settle();
    expect(tags()).toEqual(['one']);
  });

  test('reaches each tag with the arrow keys, also from right to left', async () => {
    await renderIn(design, <TagInput aria-label="Tags" defaultValue={['one', 'two', 'three']} />, {
      direction: 'rtl',
    });
    input().focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.poll(() => document.activeElement?.textContent).toBe('two');
    await userEvent.keyboard('{Delete}');
    await expect.poll(tags).toEqual(['one', 'three']);
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => document.activeElement).toBe(input());
  });

  test('takes nothing twice, and not more than it may', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Tags" name="tags">
          <TagInput maxTags={3} defaultValue={['one']} />
        </Field>
        <Button type="submit">Send</Button>
      </Form>,
    );
    input().focus();
    await userEvent.keyboard('One{Enter}');
    await expect.element(screen.getByText('“One” is there already').first()).toBeVisible();
    expect(tags()).toEqual(['one']);
    expect(input().value).toBe('');
    await userEvent.keyboard('t');
    await expect.poll(() => slots('tag-input-message').length).toBe(0);
    await userEvent.keyboard('wo,');
    pasteText('three, four, five');
    await expect.poll(tags).toEqual(['one', 'two', 'three']);
    // Nothing is lost without a word.
    expect(input().value).toBe('four, five');
    await expect.poll(() => slot('tag-input-message').textContent).toBe('No more than 3');
    await screen.getByRole('button', { name: 'Send' }).click();
    await settle();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await userEvent.fill(input(), '');
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
  });

  test('suggests tags that are not there yet, and never forces one', async () => {
    const onValueChange = vi.fn();
    await renderIn(design, <TagInput aria-label="Tags" items={labels} onValueChange={onValueChange} />);
    const options = (): (string | null)[] => slots('option-label').map((label) => label.textContent);
    await userEvent.click(input());
    await userEvent.keyboard('u');
    await expect.poll(options).toEqual(['Urgent', 'Customs']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(tags).toEqual(['Urgent']);
    await expect.poll(options).toEqual(['Customs', 'Reefer']);
    await page.getByRole('option', { name: 'Reefer' }).click();
    await expect.poll(tags).toEqual(['Urgent', 'Reefer']);
    expect(document.activeElement).toBe(input());
    // Their own word, also when a suggestion has it in it. A whole name is the suggestion itself.
    await userEvent.keyboard('cust{Enter}customs{Enter}');
    await expect.poll(tags).toEqual(['Urgent', 'Reefer', 'cust', 'Customs']);
    expect(onValueChange).toHaveBeenLastCalledWith(['u', 'r', 'cust', 'c']);
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
  });

  test('asks a server for suggestions', async () => {
    const loadItems = vi.fn((query: string) => Promise.resolve([{ value: `${query}-1`, label: `Found ${query}` }]));
    await renderIn(design, <TagInput aria-label="Tags" loadItems={loadItems} />);
    await userEvent.click(input());
    await userEvent.keyboard('kai');
    await page.getByRole('option', { name: 'Found kai' }).click();
    await expect.poll(tags).toEqual(['Found kai']);
    expect(loadItems.mock.calls.filter(([query]) => query === 'kai')).toHaveLength(1);
  });

  test('keeps its tags with Escape, which closes the list and then the window around it', async () => {
    const onOpenChange = vi.fn();
    await renderIn(
      design,
      <Dialog title="Share" defaultOpen onOpenChange={onOpenChange}>
        <TagInput aria-label="Tags" items={labels} defaultValue={['one']} />
      </Dialog>,
    );
    input().focus();
    await userEvent.keyboard('u');
    await expect.poll(() => slots('combobox-popup').length).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('combobox-popup').length).toBe(0);
    expect([tags(), input().value]).toEqual([['one'], 'u']);
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  });

  test('goes back to its first tags with the form, and a form asks for one when it must', async () => {
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <Form onFormSubmit={onFormSubmit}>
        <Field label="Tags" name="tags" required>
          <TagInput defaultValue={['one']} />
        </Field>
        <Button type="submit">Send</Button>
        <Button type="reset">Again</Button>
      </Form>,
    );
    input().focus();
    await userEvent.keyboard('{Backspace}{Backspace}');
    await expect.poll(tags).toEqual([]);
    await screen.getByRole('button', { name: 'Send' }).click();
    await expect.element(screen.getByRole('combobox', { name: 'Tags' })).toBeInvalid();
    await userEvent.keyboard('two,thr');
    await screen.getByRole('button', { name: 'Again' }).click();
    await expect.poll(tags).toEqual(['one']);
    expect(input().value).toBe('');
    expect(onFormSubmit).not.toHaveBeenCalled();
  });

  test('follows the app, and cannot be changed while it is read-only or disabled', async () => {
    function Two(): React.ReactElement {
      const [value, setValue] = React.useState<string[]>(['a']);
      return <TagInput aria-label="Tags" value={value} onValueChange={(next) => setValue(next.slice(-2))} />;
    }
    const screen = await renderIn(
      design,
      <>
        <Two />
        <TagInput aria-label="Read" readOnly defaultValue={['one']} />
        <TagInput aria-label="Off" disabled defaultValue={['two']} />
      </>,
    );
    screen.getByRole('combobox', { name: 'Tags' }).element().focus();
    await userEvent.keyboard('b{Enter}c{Enter}');
    await expect.poll(tags).toEqual(['b', 'c', 'one', 'two']);
    screen.getByRole('combobox', { name: 'Read' }).element().focus();
    await userEvent.keyboard('x{Backspace}{Backspace}');
    await settle();
    expect(tags()).toEqual(['b', 'c', 'one', 'two']);
    await expect.element(screen.getByRole('combobox', { name: 'Off' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove one' }).query()).toBeNull();
  });

  test('stays inside a phone with a long tag', async () => {
    await page.viewport(320, 600);
    await renderIn(
      design,
      <div style={{ padding: 16 }}>
        <TagInput
          aria-label="Tags"
          defaultValue={['one', 'a'.repeat(80)]}
          validate={(tag) => (tag.length > 9 ? 'too long' : null)}
        />
        <Button>Next</Button>
      </div>,
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    input().focus();
    await pressTab();
    expect(tags()).toHaveLength(2);
  });

  test('takes the suggestion that people choose, whatever the others are called', async () => {
    const onValueChange = vi.fn();
    const items = [
      { value: 'a', label: 'b' },
      { value: 'b', label: 'Blue' },
    ];
    await renderIn(design, <TagInput aria-label="Tags" items={items} onValueChange={onValueChange} />);
    await userEvent.click(input());
    await userEvent.keyboard('blu');
    await page.getByRole('option', { name: 'Blue' }).click();
    await expect.poll(tags).toEqual(['Blue']);
    expect(onValueChange.mock.calls).toEqual([[['b']]]);
  });

  test('stops a form that comes with a wrong tag, also at the first try', async () => {
    const onSubmit = vi.fn((event: React.SyntheticEvent) => event.preventDefault());
    const onFormSubmit = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <form onSubmit={onSubmit}>
          <TagInput aria-label="Tags" name="tags" defaultValue={['bad']} validate={mail} />
          <Button type="submit">Send</Button>
        </form>
        <Form onFormSubmit={onFormSubmit}>
          <Field label="Report goes to" name="tags">
            <TagInput defaultValue={['bad']} validate={mail} />
          </Field>
          <Button type="submit">Report</Button>
        </Form>
      </>,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    await screen.getByRole('button', { name: 'Report' }).click();
    await settle();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('combobox', { name: 'Report goes to' })).toHaveFocus();
  });

  test.each(['browser', 'library'])('sends what still stands in the field of a form of the %s', async (kind) => {
    const sent = vi.fn();
    const field = (
      <Field label="Tags" name="tags" required>
        <TagInput validate={mail} maxTags={2} />
      </Field>
    );
    const onSubmit = (event: React.SyntheticEvent): void => {
      event.preventDefault();
      sent({ tags: entries() });
    };
    await renderIn(
      design,
      kind === 'browser' ? <form onSubmit={onSubmit}>{field}</form> : <Form onFormSubmit={sent}>{field}</Form>,
    );
    const form = document.querySelector('form')!;
    input().focus();
    await userEvent.keyboard('a@b.example');
    form.requestSubmit();
    await expect.poll(() => sent.mock.calls.map(([values]) => values)).toEqual([{ tags: ['a@b.example'] }]);
    expect(tags()).toEqual(['a@b.example']);
    // A wrong one stops the form and says why.
    await userEvent.keyboard('kai');
    form.requestSubmit();
    await expect.poll(tags).toEqual(['a@b.example', 'kai']);
    await expect.poll(() => slot('tag-input-message').textContent).toBe('kai: no address');
    await settle();
    expect(sent).toHaveBeenCalledOnce();
    await page.getByRole('button', { name: 'Remove kai' }).click();
    input().focus();
    // So does one that has no room.
    await userEvent.keyboard('c@d.example,e@f.example');
    form.requestSubmit();
    await expect.poll(() => slot('tag-input-message').textContent).toBe('No more than 2');
    await settle();
    expect(input().value).toBe('e@f.example');
    expect(sent).toHaveBeenCalledOnce();
  });

  test('leaves the keys of an input method alone', async () => {
    await renderIn(design, <TagInput aria-label="Tags" defaultValue={['one', 'two']} />);
    input().focus();
    // No browser lets a test type with an input method in all of them.
    const press = (init: KeyboardEventInit): boolean =>
      input().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true, ...init }),
      );
    input().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    press({ isComposing: true, keyCode: 229 });
    press({ isComposing: true, keyCode: 229 });
    input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    // Safari sends the last one after the end.
    press({ keyCode: 229 });
    await settle();
    expect(tags()).toEqual(['one', 'two']);
    expect(document.querySelector('[data-marked]')).toBeNull();
    await userEvent.keyboard('{Backspace}{Backspace}');
    await expect.poll(tags).toEqual(['one']);
  });

  test('keeps pasted texts apart that had no room', async () => {
    await renderIn(design, <TagInput aria-label="Tags" maxTags={3} defaultValue={['one', 'two']} />);
    input().focus();
    pasteText('three, four, five');
    await expect.poll(tags).toEqual(['one', 'two', 'three']);
    await page.getByRole('button', { name: 'Remove one' }).click();
    await page.getByRole('button', { name: 'Remove two' }).click();
    input().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(tags).toEqual(['three', 'four', 'five']);
    expect(input().value).toBe('');
  });

  test('takes words that JavaScript also knows', async () => {
    await renderIn(design, <TagInput aria-label="Tags" />);
    input().focus();
    await userEvent.keyboard('constructor{Enter}');
    await expect.poll(tags).toEqual(['constructor']);
    await expect.element(page.getByRole('button', { name: 'Remove constructor' })).toBeVisible();
  });

  test('marks the wrong one of two with the same name', async () => {
    const items = [
      { value: 'x', label: 'Same' },
      { value: 'y', label: 'Same' },
    ];
    const validate = (tag: string): string | null => (tag === 'y' ? 'closed' : null);
    await renderIn(design, <TagInput aria-label="Tags" items={items} defaultValue={['x', 'y']} validate={validate} />);
    expect(slots('combobox-chip').map((chip) => 'invalid' in chip.dataset)).toEqual([false, true]);
  });

  test('says that it is open when people see a list, and asks another source again', async () => {
    const onOpenChange = vi.fn();
    const loadItems = vi.fn((query: string) => Promise.resolve(query ? labels : []));
    let change: (source: string) => void = () => undefined;
    function Sources(): React.ReactElement {
      const [source, setSource] = React.useState('a');
      change = setSource;
      return (
        <TagInput
          aria-label="Tags"
          source={source}
          loadItems={(query) => loadItems(query)}
          onOpenChange={onOpenChange}
        />
      );
    }
    await renderIn(design, <Sources />);
    await userEvent.click(input());
    await expect.poll(() => loadItems.mock.calls.length).toBe(1);
    await settle();
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.keyboard('u');
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true]]);
    expect(slots('combobox-popup')).toHaveLength(1);
    change('b');
    await expect.poll(() => loadItems.mock.calls.length).toBe(3);
  });
});
