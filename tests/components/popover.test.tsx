import { Button, ControlSizeProvider, Field, Popover, PopoverClose, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isInSight, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const closed = async (): Promise<void> => {
  await expect.poll(() => slots('popover').length).toBe(0);
};
const long = 'Donaudampfschifffahrtsgesellschaftskapitänsmütze';

describe.each(designs)('Popover in $id', (design) => {
  test('opens with the keyboard, takes the focus and gives it back', async () => {
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <Popover
        trigger={<Button>Filter</Button>}
        title="Show crossings"
        description="Until you change it."
        footer={<PopoverClose>Done</PopoverClose>}
        onOpenChange={onOpenChange}
      >
        <TextField aria-label="Port" />
      </Popover>,
    );
    await pressTab();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('dialog', { name: 'Show crossings' })).toBeVisible();
    await expect.element(page.getByRole('textbox', { name: 'Port' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('popover').length).toBe(0);
    await expect.element(screen.getByRole('button', { name: 'Filter' })).toHaveFocus();
    await screen.getByRole('button', { name: 'Filter' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.poll(() => slots('popover').length).toBe(0);
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  test('stays in the window with a long text, which scrolls', async () => {
    await renderIn(
      design,
      <Popover trigger={<Button>Log</Button>} aria-label="Log" defaultOpen>
        {Array.from({ length: 200 }, (_, index) => (
          <p key={index}>Line {index}</p>
        ))}
      </Popover>,
    );
    await expect.poll(() => slots('popover-body').length).toBe(1);
    await expect.poll(() => slot('popover').getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
    const body = slot('popover-body');
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    // Nothing in it can get the focus, so the keyboard scrolls the text itself.
    await expect.poll(() => body.tabIndex).toBe(0);
  });

  test('leaves the page behind it alone, and closes with a press there', async () => {
    const onPrint = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <Popover trigger={<Button>Filter</Button>} title="Show">
          West
        </Popover>
        <Button onClick={onPrint} style={{ marginInlineStart: 400 }}>
          Print
        </Button>
      </>,
    );
    await screen.getByRole('button', { name: 'Filter' }).click();
    await expect.poll(() => slots('popover').length).toBe(1);
    await screen.getByRole('button', { name: 'Print' }).click();
    await closed();
    expect(onPrint).toHaveBeenCalledTimes(1);
  });

  test('passes on size, side, align, the name and the place of the focus', async () => {
    function Wind(): React.ReactElement {
      const force = React.useRef<HTMLInputElement>(null);
      return (
        <Popover
          trigger={<Button style={{ marginBlockStart: 400, marginInlineStart: 800 }}>Wind</Button>}
          aria-label="Wind"
          size="lg"
          side="top"
          align="end"
          initialFocus={force}
        >
          <TextField aria-label="From" />
          <TextField ref={force} aria-label="Force" />
        </Popover>
      );
    }
    const screen = await renderIn(design, <Wind />);
    await screen.getByRole('button', { name: 'Wind' }).click();
    await expect.element(page.getByRole('dialog', { name: 'Wind' })).toBeVisible();
    await expect.element(page.getByRole('textbox', { name: 'Force' })).toHaveFocus();
    await expect.poll(() => slot('popover').dataset).toMatchObject({ size: 'lg', side: 'top', align: 'end' });
    expect(slots('popover-header')).toHaveLength(0);
    expect(slots('popover-footer')).toHaveLength(0);
  });

  test('keeps what the app gave to the button', async () => {
    const [ref, onClick] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <>
        <Popover
          title="Wind"
          trigger={
            <Button ref={ref} onClick={onClick} id="wind" data-test="yes" variant="primary">
              Wind
            </Button>
          }
        >
          West
        </Popover>
        <Popover title="Tide" trigger={<Button disabled>Tide</Button>}>
          High
        </Popover>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Wind' });
    await button.click();
    await expect.element(page.getByRole('dialog', { name: 'Wind' })).toBeVisible();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledWith(button.element());
    expect((button.element() as HTMLElement).dataset).toMatchObject({
      test: 'yes',
      variant: 'primary',
      slot: 'button',
    });
    expect(button.element().id).toBe('wind');
    expect(button.element().getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{Escape}');
    await closed();
    (screen.getByRole('button', { name: 'Tide' }).element() as HTMLElement).click();
    await settle();
    expect(slots('popover')).toHaveLength(0);
  });

  test('follows the parent when it is controlled', async () => {
    const onOpenChange = vi.fn();
    const example = (open: boolean): React.ReactElement => (
      <Popover title="Wind" trigger={<Button>Wind</Button>} open={open} onOpenChange={onOpenChange}>
        West
      </Popover>
    );
    const screen = await renderAgainIn(design, example(false));
    await screen.getByRole('button', { name: 'Wind' }).click();
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true]]);
    await settle();
    expect(slots('popover')).toHaveLength(0);
    await screen.rerender(example(true));
    await expect.poll(() => slots('popover').length).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(slots('popover')).toHaveLength(1);
  });

  test('says its title first, and stands on its own in a small field with an error', async () => {
    const screen = await renderIn(
      design,
      <ControlSizeProvider size="xs">
        <Field label="Outside" error="Not this one">
          <Popover title="Wind" description="At berth 2" trigger={<Button>Wind</Button>} footer={<Button>Save</Button>}>
            <Field label="Force">
              <TextField />
            </Field>
          </Popover>
        </Field>
      </ControlSizeProvider>,
    );
    await screen.getByRole('button', { name: 'Wind' }).click();
    const dialog = page.getByRole('dialog', { name: 'Wind' });
    await expect.element(dialog).toHaveAccessibleDescription('At berth 2');
    const start = [...slot('popover').children].find((part) => !part.hasAttribute('data-base-ui-focus-guard'));
    expect(start).toBe(slot('popover-header'));
    expect(slot('popover-header').firstElementChild).toBe(slot('popover-title'));
    const save = page.getByRole('button', { name: 'Save' }).element() as HTMLElement;
    expect(save.dataset['size']).toBe('md');
    expect(page.getByRole('textbox', { name: 'Force' }).element().getAttribute('aria-invalid')).not.toBe('true');
  });

  test.each(['ltr', 'rtl'] as const)('stands at the end and at the start of its button, %s', async (direction) => {
    const trigger = <Button style={{ marginInline: 500 }}>Wind</Button>;
    await renderIn(
      design,
      <>
        <Popover trigger={trigger} aria-label="End" side="inline-end" defaultOpen>
          West
        </Popover>
      </>,
      { direction },
    );
    await expect.poll(() => slots('popover').length).toBe(1);
    const middle = (element: Element): number => {
      const { left, width } = element.getBoundingClientRect();
      return left + width / 2;
    };
    await expect
      .poll(() => Math.sign(middle(slot('popover')) - middle(slot('button'))))
      .toBe(direction === 'ltr' ? 1 : -1);
  });

  test('has room for long words on the smallest phone, and keeps its buttons in view', async () => {
    await page.viewport(320, 400);
    await renderIn(
      design,
      <Popover
        trigger={<Button>Kapitän</Button>}
        title={long}
        description={`${long} ${long}`}
        size="lg"
        defaultOpen
        footer={
          <>
            <PopoverClose>Zurücksetzen</PopoverClose>
            <PopoverClose variant="primary">Überfahrten anzeigen</PopoverClose>
          </>
        }
      >
        {Array.from({ length: 30 }, (_, index) => (
          <p key={index}>
            {long} {index}
          </p>
        ))}
      </Popover>,
    );
    const show = page.getByRole('button', { name: 'Überfahrten anzeigen' });
    await expect.poll(() => isInSight(show.element())).toBe(true);
    const box = slot('popover').getBoundingClientRect();
    expect([box.left >= 0, box.top >= 0, box.right <= 320, box.bottom <= 400]).toEqual([true, true, true, true]);
    for (const part of ['popover', 'popover-title', 'popover-description', 'popover-body'])
      expect(slot(part).scrollWidth, part).toBeLessThanOrEqual(slot(part).clientWidth + 1);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });
});
