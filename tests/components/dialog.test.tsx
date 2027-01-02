import { Button, Dialog, DialogClose, Field, Select, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { holdFrames, openPopups, pressTab, renderIn, settle, slot, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const closed = async (): Promise<void> => {
  await expect.poll(() => slots('dialog').length).toBe(0);
};

describe.each(designs)('Dialog in $id', (design) => {
  test('has all that people type right after it opens, before the browser has drawn a frame', async () => {
    const screen = await renderIn(
      design,
      <Dialog title="Add crossing" trigger={<Button>Add</Button>}>
        <TextField aria-label="Ship" />
      </Dialog>,
    );
    await pressTab();
    const release = holdFrames();
    try {
      await userEvent.keyboard('{Enter}Eider');
      expect((screen.getByRole('textbox', { name: 'Ship' }).element() as HTMLInputElement).value).toBe('Eider');
    } finally {
      release();
    }
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect.element(screen.getByRole('button', { name: 'Add' })).toHaveFocus();
  });

  test('does not get the key that opens it', async () => {
    function App(): React.ReactElement {
      const [open, setOpen] = React.useState(false);
      React.useEffect(() => {
        const press = ({ key }: KeyboardEvent): void => {
          if (key === 'n') setOpen(true);
        };
        document.addEventListener('keydown', press);
        return () => document.removeEventListener('keydown', press);
      }, []);
      return (
        <Dialog title="Add crossing" open={open} onOpenChange={setOpen}>
          <TextField aria-label="Ship" />
        </Dialog>
      );
    }
    const screen = await renderIn(design, <App />);
    await userEvent.keyboard('n');
    const ship = screen.getByRole('textbox', { name: 'Ship' });
    await expect.element(ship).toHaveFocus();
    await expect.element(ship).toHaveValue('');
  });

  test('shows the control that gets the focus, also far down', async () => {
    function App(): React.ReactElement {
      const field = React.useRef<HTMLInputElement>(null);
      return (
        <Dialog title="Add crossing" trigger={<Button>Add</Button>} initialFocus={field}>
          <div style={{ height: 3000 }} />
          <TextField aria-label="Ship" ref={field} />
        </Dialog>
      );
    }
    const screen = await renderIn(design, <App />);
    await screen.getByRole('button', { name: 'Add' }).click();
    await expect.element(screen.getByRole('textbox', { name: 'Ship' })).toHaveFocus();
    await expect.element(screen.getByRole('textbox', { name: 'Ship' })).toBeInViewport();
  });

  const example = (
    <Dialog
      title="Add crossing"
      description="It appears in the timetable at once."
      trigger={<Button>Add</Button>}
      footer={<DialogClose>Cancel</DialogClose>}
    >
      <Field label="Ship">
        <TextField type="search" />
      </Field>
      <Field label="Port">
        <Select items={ports} defaultValue="sundholm" />
      </Field>
    </Dialog>
  );

  test('has a name and a description, takes the focus and gives it back', async () => {
    const screen = await renderIn(design, example);
    await screen.getByRole('button', { name: 'Add' }).click();
    const dialog = screen.getByRole('dialog', { name: 'Add crossing' });
    await expect.element(dialog).toHaveAccessibleDescription('It appears in the timetable at once.');
    await expect.element(screen.getByRole('searchbox', { name: 'Ship' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect.element(screen.getByRole('button', { name: 'Add' })).toHaveFocus();
  });

  test('gives the focus to what it has made', async () => {
    function List(): React.ReactElement {
      const made = React.useRef<HTMLInputElement>(null);
      return (
        <>
          <Dialog
            title="New list"
            trigger={<Button>Add</Button>}
            finalFocus={made}
            footer={<DialogClose>Make</DialogClose>}
          />
          <TextField ref={made} aria-label="First task" />
        </>
      );
    }
    const screen = await renderIn(design, <List />);
    await screen.getByRole('button', { name: 'Add' }).click();
    await screen.getByRole('button', { name: 'Make' }).click();
    await closed();
    await expect.element(screen.getByRole('textbox', { name: 'First task' })).toHaveFocus();
  });

  test('keeps the keyboard inside', async () => {
    const screen = await renderIn(design, example);
    await screen.getByRole('button', { name: 'Add' }).click();
    await expect.element(screen.getByRole('searchbox', { name: 'Ship' })).toHaveFocus();
    for (let press = 0; press < 8; press += 1) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await pressTab();
      expect(slot('dialog').contains(document.activeElement), `after ${press + 1} times Tab`).toBe(true);
    }
  });

  test('Escape closes one layer at a time', async () => {
    const screen = await renderIn(design, example);
    await screen.getByRole('button', { name: 'Add' }).click();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Ship' }), 'Tij');
    await userEvent.keyboard('{Escape}');
    await expect.element(screen.getByRole('searchbox', { name: 'Ship' })).toHaveValue('');
    await screen.getByRole('combobox', { name: 'Port' }).click();
    await expect.element(screen.getByRole('listbox')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.poll(openPopups).toBe(0);
    expect(slots('dialog')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    await closed();
  });

  test('closes with its own button and with a press outside', async () => {
    const screen = await renderIn(design, example);
    await screen.getByRole('button', { name: 'Add' }).click();
    await screen.getByRole('button', { name: 'Cancel' }).click();
    await closed();
    await screen.getByRole('button', { name: 'Add' }).click();
    await expect.poll(() => slots('dialog').length).toBe(1);
    await userEvent.click(slot('dialog-viewport'), { position: { x: 5, y: 700 } });
    await closed();
  });

  test('stays open on a press outside when it is not dismissible', async () => {
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <Dialog title="Edit" defaultOpen dismissible={false} onOpenChange={onOpenChange}>
        <TextField aria-label="Ship" />
      </Dialog>,
    );
    await expect.element(screen.getByRole('dialog')).toBeVisible();
    await userEvent.click(slot('dialog-viewport'), { position: { x: 5, y: 700 } });
    await settle();
    expect(slots('dialog')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  test('only closes when the parent says so when it is controlled', async () => {
    function Stubborn(): React.ReactElement {
      const [tries, setTries] = React.useState(0);
      return (
        <Dialog title={`Tried ${tries}`} open={tries < 2} onOpenChange={() => setTries(tries + 1)}>
          <TextField aria-label="Ship" />
        </Dialog>
      );
    }
    const screen = await renderIn(design, <Stubborn />);
    await expect.element(screen.getByRole('textbox')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(screen.getByRole('dialog', { name: 'Tried 1' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await closed();
  });

  test('scrolls long content inside the window, on a phone too', async () => {
    await page.viewport(390, 500);
    const lines = Array.from({ length: 80 }, (_, index) => `Line ${index}`);
    const screen = await renderIn(
      design,
      <Dialog title="Long" defaultOpen footer={<DialogClose>Done</DialogClose>}>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </Dialog>,
    );
    await expect.element(screen.getByRole('button', { name: 'Done' })).toBeInViewport({ ratio: 1 });
    const box = slot('dialog').getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(500);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(390);
    expect(slot('dialog-body').scrollHeight).toBeGreaterThan(slot('dialog-body').clientHeight);
  });

  test('long text without a control in it can be scrolled with the keyboard', async () => {
    const lines = Array.from({ length: 80 }, (_, index) => `Line ${index}`);
    await renderIn(
      design,
      <Dialog title="Terms" defaultOpen footer={<DialogClose>Done</DialogClose>}>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </Dialog>,
    );
    await expect.element(slot('dialog-body')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.poll(() => slot('dialog-body').scrollTop).toBeGreaterThan(0);
  });
});

test('gives the focus back when the app closes it while a list in it is open', async () => {
  function Timed(): React.ReactElement {
    const [open, setOpen] = React.useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open</Button>
        <Dialog title="Berth" open={open} onOpenChange={setOpen}>
          <Select
            aria-label="Quay"
            items={[{ value: 'east', label: 'East' }]}
            onOpenChange={(isOpen) => isOpen && setTimeout(() => setOpen(false), 200)}
          />
        </Dialog>
      </>
    );
  }
  await renderIn(designs[0]!, <Timed />);
  await userEvent.click(page.getByRole('button', { name: 'Open' }));
  await userEvent.click(page.getByRole('combobox', { name: 'Quay' }));
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  await expect.poll(() => document.activeElement?.textContent).toBe('Open');
});
