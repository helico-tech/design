import { ConfirmDialog, InlineEdit, NumberField, SidePanel, TextField } from '@helico-tech/ui';
import { expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, settle } from '../support/render';

/** A key that belongs to an input method: while it writes, and as Safari sends the last one, after the sign is there. */
async function sendBoth(input: Element, key: string): Promise<void> {
  (input as HTMLElement).focus();
  for (const kind of [{ isComposing: true }, { keyCode: 229 }])
    input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...kind }));
  await settle();
}

test('a key of an input method does nothing else', async () => {
  const did = vi.fn();
  const screen = await renderIn(
    designs[0]!,
    <>
      <SidePanel open title="Ship" onClose={() => did('close')}>
        <TextField aria-label="Name" />
      </SidePanel>
      <TextField aria-label="Find" type="search" defaultValue="Nor" onValueChange={() => did('clear')} />
      <InlineEdit label="Title" value="Norvik" onCommit={() => did('save')} onCancel={() => did('cancel')} />
      <NumberField aria-label="Cars" onValueChange={() => did('number')} />
    </>,
  );
  await sendBoth(screen.getByRole('textbox', { name: 'Name' }).element(), 'Escape');
  await sendBoth(screen.getByRole('searchbox', { name: 'Find' }).element(), 'Escape');
  await screen.getByRole('button', { name: 'Norvik' }).click();
  const title = screen.getByRole('textbox', { name: 'Title' }).element();
  await sendBoth(title, 'Enter');
  await sendBoth(title, 'Escape');
  await sendBoth(screen.getByRole('textbox', { name: 'Cars' }).element(), 'ArrowUp');
  expect(did.mock.calls).toEqual([]);
});

test('and never confirms that something goes away', async () => {
  const onConfirm = vi.fn();
  const screen = await renderIn(
    designs[0]!,
    <ConfirmDialog
      open
      onOpenChange={() => undefined}
      title="Delete Norvik?"
      confirmText="Delete"
      requireTyping="x"
      onConfirm={onConfirm}
    />,
  );
  const input = screen.getByRole('textbox');
  await input.fill('x');
  await sendBoth(input.element(), 'Enter');
  expect(onConfirm).not.toHaveBeenCalled();
});
