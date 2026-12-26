import { Field, Select, TextField } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { holdFrames, openPopups, pressTab, renderIn, settle, slot, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'krakvik', label: 'Kråkvik', disabled: true },
  { value: 'sundholm', label: 'Sundholm' },
  { value: 'oosterbaai', label: 'Oosterbaai' },
];
const highlighted = (): string | undefined =>
  document.querySelector('[data-slot="select-item"][data-highlighted]')?.textContent;

describe.each(designs)('Select in $id', (design) => {
  test('works with the keyboard, and gives the focus back', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Select aria-label="Port" items={ports} defaultValue="veldhaven" onValueChange={onValueChange} />,
    );
    const trigger = screen.getByRole('combobox', { name: 'Port' });
    await pressTab();
    await expect.element(trigger).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(screen.getByRole('listbox')).toBeVisible();
    await expect.poll(highlighted).toBe('Veldhaven');
    // Kråkvik cannot be chosen, but it can be found: people should know that it exists.
    await userEvent.keyboard('{End}');
    await expect.poll(highlighted).toBe('Oosterbaai');
    await userEvent.keyboard('{Enter}');
    await expect.poll(openPopups).toBe(0);
    await expect.element(trigger).toHaveFocus();
    await expect.element(trigger).toHaveTextContent('Oosterbaai');
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('oosterbaai');
  });

  test('takes the next key at once, before the browser has drawn a frame', async () => {
    const screen = await renderIn(design, <Select aria-label="Port" items={ports} defaultValue="veldhaven" />);
    await pressTab();
    const release = holdFrames();
    try {
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(highlighted).toBe('Veldhaven');
      await userEvent.keyboard('{End}');
      await expect.poll(highlighted).toBe('Oosterbaai');
      await expect.element(screen.getByRole('option', { name: 'Oosterbaai' })).toHaveFocus();
    } finally {
      release();
    }
  });

  test('finds an option by typing, and Escape changes nothing', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Select aria-label="Port" items={ports} defaultValue="veldhaven" onValueChange={onValueChange} />,
    );
    await screen.getByRole('combobox').click();
    await expect.element(screen.getByRole('listbox')).toBeVisible();
    await userEvent.keyboard('su');
    await expect.poll(highlighted).toBe('Sundholm');
    await userEvent.keyboard('{Escape}');
    await expect.poll(openPopups).toBe(0);
    await expect.element(screen.getByRole('combobox')).toHaveTextContent('Veldhaven');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  test('chooses with the pointer, but not a disabled option', async () => {
    const screen = await renderIn(design, <Select aria-label="Port" items={ports} defaultValue="veldhaven" />);
    await screen.getByRole('combobox').click();
    await screen.getByRole('option', { name: 'Kråkvik' }).click({ force: true });
    await settle();
    expect(openPopups()).toBe(1);
    await screen.getByRole('option', { name: 'Sundholm' }).click();
    await expect.element(screen.getByRole('combobox')).toHaveTextContent('Sundholm');
  });

  test('shows only what the parent gives it when it is controlled', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Select aria-label="Port" items={ports} value="veldhaven" onValueChange={onValueChange} />,
    );
    await screen.getByRole('combobox').click();
    await screen.getByRole('option', { name: 'Sundholm' }).click();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith('sundholm');
    await expect.poll(openPopups).toBe(0);
    await expect.element(screen.getByRole('combobox')).toHaveTextContent('Veldhaven');
  });

  test('sends its value with a form, and stops the form while it is empty', async () => {
    const sent = vi.fn();
    const screen = await renderIn(
      design,
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sent(Object.fromEntries(new FormData(event.currentTarget)));
        }}
      >
        <Field label="Ship" name="ship">
          <TextField defaultValue="Tij" />
        </Field>
        <Field label="Port" required>
          <Select items={ports} name="port" placeholder="Choose" />
        </Field>
        <button type="submit">Send</button>
      </form>,
    );
    await screen.getByRole('button', { name: 'Send' }).click();
    expect(sent).not.toHaveBeenCalled();
    await screen.getByRole('combobox', { name: 'Port' }).click();
    await screen.getByRole('option', { name: 'Sundholm' }).click();
    await expect.poll(openPopups).toBe(0);
    await screen.getByRole('button', { name: 'Send' }).click();
    expect(sent).toHaveBeenCalledExactlyOnceWith({ ship: 'Tij', port: 'sundholm' });
  });

  test('does not open while disabled', async () => {
    const screen = await renderIn(design, <Select aria-label="Port" items={ports} disabled defaultValue="veldhaven" />);
    await screen.getByRole('combobox').click({ force: true });
    await settle();
    expect(openPopups()).toBe(0);
  });

  test('shows its options while read-only, but does not change', async () => {
    const onValueChange = vi.fn();
    const screen = await renderIn(
      design,
      <Select aria-label="Port" items={ports} readOnly defaultValue="veldhaven" onValueChange={onValueChange} />,
    );
    await expect.element(screen.getByRole('combobox')).toHaveAttribute('aria-readonly', 'true');
    await screen.getByRole('combobox').click();
    await screen.getByRole('option', { name: 'Sundholm' }).click();
    await settle();
    expect(onValueChange).not.toHaveBeenCalled();
    await expect.element(screen.getByRole('combobox')).toHaveTextContent('Veldhaven');
  });

  test('names its groups', async () => {
    const screen = await renderIn(
      design,
      <Select aria-label="Port" defaultValue="sundholm" items={[{ label: 'North', options: ports }]} />,
    );
    await screen.getByRole('combobox').click();
    await expect.element(screen.getByRole('group', { name: 'North' })).toBeVisible();
  });

  test('scrolls a long list inside the window', async () => {
    const many = Array.from({ length: 200 }, (_, index) => ({ value: `${index}`, label: `Berth ${index}` }));
    const screen = await renderIn(design, <Select aria-label="Berth" items={many} defaultValue="150" />);
    await screen.getByRole('combobox').click();
    await expect.element(screen.getByRole('option', { name: 'Berth 150' })).toBeInViewport();
    const box = slot('select-popup').getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.bottom).toBeLessThanOrEqual(innerHeight);
    expect(slot('select-list').scrollHeight).toBeGreaterThan(slot('select-list').clientHeight);
  });
});

test.each(packagedDesigns)('the arrows of a long list in $id never cover the chosen row', async (design) => {
  const times = Array.from({ length: 60 }, (_, index) => ({ value: `t${index}`, label: `Crossing ${index}` }));
  const screen = await renderIn(
    design,
    // Far enough from the top for rows above and below the chosen one.
    <div style={{ paddingTop: 300 }}>
      <Select aria-label="Time" items={times} defaultValue="t30" />
    </div>,
  );
  await screen.getByRole('combobox').click();
  await expect.poll(openPopups).toBe(1);
  await expect.poll(() => slots('select-scroll-arrow').length).toBe(2);
  const [up, down] = slots('select-scroll-arrow').map((arrow) => arrow.getBoundingClientRect());
  const row = document.querySelector('[data-slot="select-item"][data-selected]')!.getBoundingClientRect();
  expect(row.top).toBeGreaterThanOrEqual(up!.bottom - 1);
  expect(row.bottom).toBeLessThanOrEqual(down!.top + 1);
});

test.each(packagedDesigns)('Select in $id opens where the design says', async (design) => {
  const screen = await renderIn(
    design,
    <div style={{ padding: 200 }}>
      <Select aria-label="Port" items={ports} defaultValue="sundholm" />
    </div>,
  );
  await screen.getByRole('combobox').click();
  await expect.element(screen.getByRole('option', { name: 'Sundholm' })).toBeVisible();
  const trigger = slot('select-value').getBoundingClientRect();
  const item = document
    .querySelector('[data-slot="select-item"][data-selected] [data-slot="select-item-text"]')
    ?.getBoundingClientRect();
  if (design.options.select.overlapTrigger) {
    // Text on text, as if only the frame around it changed.
    await expect.poll(() => Math.abs((item?.top ?? 0) - trigger.top)).toBeLessThanOrEqual(1);
    expect(Math.abs((item?.left ?? 0) - trigger.left)).toBeLessThanOrEqual(1);
  } else {
    expect(slot('select-popup').getBoundingClientRect().top).toBeGreaterThanOrEqual(
      slot('select-trigger').getBoundingClientRect().bottom,
    );
  }
});
