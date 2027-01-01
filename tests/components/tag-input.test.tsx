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
});
