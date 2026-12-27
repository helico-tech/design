import { Button, Drawer, DrawerClose, Field, Select, TextField } from '@helico-tech/ui';
import * as React from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isInSight, openPopups, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

const { innerWidth: width, innerHeight: height } = window;
afterEach(async () => {
  await page.viewport(width, height);
});
const long = 'Donaudampfschifffahrtsgesellschaftskapitänsmütze';
const closed = async (): Promise<void> => {
  await expect.poll(() => slots('drawer').length).toBe(0);
};
const drawer = (
  <Drawer trigger={<Button>Ship</Button>} title="Meridiaan" footer={<DrawerClose>Done</DrawerClose>}>
    <TextField aria-label="Captain" />
  </Drawer>
);

describe.each(designs)('Drawer in $id', (design) => {
  test('comes from the side, starts at the first field and gives the focus back', async () => {
    await page.viewport(1000, 700);
    const screen = await renderIn(design, drawer);
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.element(page.getByRole('dialog', { name: 'Meridiaan' })).toBeVisible();
    await expect.element(page.getByRole('textbox', { name: 'Captain' })).toHaveFocus();
    expect(slot('drawer').dataset['side']).toBe('end');
    await expect.poll(() => Math.round(slot('drawer').getBoundingClientRect().right)).toBeGreaterThan(960);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('drawer').length).toBe(0);
    await expect.element(screen.getByRole('button', { name: 'Ship' })).toHaveFocus();
  });

  test('is at the other side in a language from right to left', async () => {
    await page.viewport(1000, 700);
    const screen = await renderIn(design, drawer, { direction: 'rtl' });
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.poll(() => slots('drawer').length).toBe(1);
    await expect.poll(() => Math.round(slot('drawer').getBoundingClientRect().left)).toBeLessThan(40);
    expect(slot('drawer').dataset['swipeDirection']).toBe('left');
  });

  test('is a sheet at the bottom of a phone', async () => {
    await page.viewport(390, 700);
    const screen = await renderIn(design, drawer);
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.poll(() => slots('drawer').length).toBe(1);
    expect(slot('drawer').dataset['side']).toBe('bottom');
    expect(slot('drawer').dataset['swipeDirection']).toBe('down');
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.poll(() => slots('drawer').length).toBe(0);
  });

  test('passes on side, size, description and the places of the focus', async () => {
    await page.viewport(1000, 700);
    function Ship(): React.ReactElement {
      const [draught, print] = [React.useRef<HTMLInputElement>(null), React.useRef<HTMLButtonElement>(null)];
      return (
        <>
          <Button ref={print}>Print</Button>
          <Drawer
            trigger={<Button>Ship</Button>}
            title="Meridiaan"
            description="Built in 2014"
            side="start"
            size="lg"
            initialFocus={draught}
            finalFocus={print}
          >
            <TextField aria-label="Captain" />
            <TextField ref={draught} aria-label="Draught" />
          </Drawer>
        </>
      );
    }
    const screen = await renderIn(design, <Ship />);
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.element(page.getByRole('dialog', { name: 'Meridiaan' })).toHaveAccessibleDescription('Built in 2014');
    await expect.element(page.getByRole('textbox', { name: 'Draught' })).toHaveFocus();
    expect(slot('drawer').dataset).toMatchObject({ side: 'start', size: 'lg', swipeDirection: 'left' });
    expect(slot('drawer-viewport').dataset['side']).toBe('start');
    await expect.poll(() => Math.round(slot('drawer').getBoundingClientRect().left)).toBeLessThan(40);
    expect(slots('drawer-footer')).toHaveLength(0);
    expect(slots('drawer-handle')).toHaveLength(0);
    await userEvent.keyboard('{Escape}');
    await closed();
    await expect.element(screen.getByRole('button', { name: 'Print' })).toHaveFocus();
  });

  test('closes with the cross and with a press beside it, and tells the app', async () => {
    await page.viewport(1000, 700);
    const onOpenChange = vi.fn();
    const screen = await renderIn(
      design,
      <Drawer trigger={<Button>Ship</Button>} title="Meridiaan" size="sm" onOpenChange={onOpenChange}>
        Text
      </Drawer>,
      { strings: { close: 'Schließen' } },
    );
    await screen.getByRole('button', { name: 'Ship' }).click();
    await page.getByRole('button', { name: 'Schließen' }).click();
    await closed();
    await screen.getByRole('button', { name: 'Ship' }).click();
    await expect.poll(() => slots('drawer').length).toBe(1);
    await userEvent.click(slot('drawer-viewport'), { position: { x: 5, y: 650 } });
    await closed();
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  test('stays on a press beside it when it is not dismissible, and does not say that it can be pulled', async () => {
    await page.viewport(390, 700);
    const onOpenChange = vi.fn();
    await renderIn(
      design,
      <Drawer title="Meridiaan" defaultOpen dismissible={false} onOpenChange={onOpenChange}>
        <TextField aria-label="Captain" />
      </Drawer>,
    );
    await expect.poll(() => slots('drawer').length).toBe(1);
    expect(slots('drawer-handle')).toHaveLength(0);
    await userEvent.click(slot('drawer-viewport'), { position: { x: 5, y: 5 } });
    await settle();
    expect(slots('drawer')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    await closed();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  test('follows the parent when it is controlled', async () => {
    const onOpenChange = vi.fn();
    const example = (open: boolean): React.ReactElement => (
      <Drawer title="Meridiaan" open={open} onOpenChange={onOpenChange}>
        <TextField aria-label="Captain" />
      </Drawer>
    );
    const screen = await renderAgainIn(design, example(true));
    await expect.element(page.getByRole('textbox', { name: 'Captain' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => onOpenChange.mock.calls).toEqual([[false]]);
    await settle();
    expect(slots('drawer')).toHaveLength(1);
    await screen.rerender(example(false));
    await closed();
  });

  test('keeps the keyboard inside, and Escape closes one layer at a time', async () => {
    const ports = [{ value: 'veldhaven', label: 'Veldhaven' }];
    await renderIn(
      design,
      <>
        <Button>Behind</Button>
        <Drawer title="Meridiaan" defaultOpen footer={<DrawerClose>Done</DrawerClose>}>
          <Field label="Port">
            <Select items={ports} />
          </Field>
        </Drawer>
      </>,
    );
    const port = page.getByRole('combobox', { name: 'Port' });
    await expect.element(port).toHaveFocus();
    for (let press = 0; press < 6; press += 1) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await pressTab();
      expect(slot('drawer').contains(document.activeElement), `after ${press + 1} times Tab`).toBe(true);
    }
    await port.click();
    await expect.poll(openPopups).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(openPopups).toBe(0);
    expect(slots('drawer')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    await closed();
  });

  test('keeps what people typed when the window becomes as narrow as a phone', async () => {
    await page.viewport(1000, 700);
    await renderIn(design, <React.Fragment>{React.cloneElement(drawer, { defaultOpen: true })}</React.Fragment>);
    await page.getByRole('textbox', { name: 'Captain' }).fill('Ines');
    await page.viewport(390, 700);
    await expect.poll(() => slot('drawer').dataset['side']).toBe('bottom');
    await expect.element(page.getByRole('textbox', { name: 'Captain' })).toHaveValue('Ines');
    await expect.element(page.getByRole('textbox', { name: 'Captain' })).toHaveFocus();
  });

  test('has room for long words on the smallest phone, and only its middle scrolls', async () => {
    await page.viewport(320, 480);
    await renderIn(
      design,
      <Drawer
        title={long}
        description={long}
        defaultOpen
        footer={
          <>
            <DrawerClose>Zurücksetzen</DrawerClose>
            <DrawerClose variant="primary">Überfahrten anzeigen</DrawerClose>
          </>
        }
      >
        {Array.from({ length: 40 }, (_, index) => (
          <p key={index}>
            {long} {index}
          </p>
        ))}
      </Drawer>,
    );
    const show = page.getByRole('button', { name: 'Überfahrten anzeigen' });
    await expect
      .poll(() => {
        const { left, top, right, bottom } = show.element().getBoundingClientRect();
        return left >= 0 && right <= 320 && document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
      })
      .toSatisfy((hit: Element | false | null) => hit !== false && show.element().contains(hit));
    const box = slot('drawer').getBoundingClientRect();
    expect([box.left >= 0, box.top >= 0, box.right <= 320, box.bottom <= 480]).toEqual([true, true, true, true]);
    for (const part of ['drawer', 'drawer-title', 'drawer-description', 'drawer-body'])
      expect(slot(part).scrollWidth, part).toBeLessThanOrEqual(slot(part).clientWidth + 1);
    // Nothing in it can get the focus, so the keyboard scrolls the text itself.
    await expect.element(slot('drawer-body')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.poll(() => slot('drawer-body').scrollTop).toBeGreaterThan(0);
  });

  /** Down with a finger, as a browser says it. */
  async function pull(part: Element, by: number): Promise<void> {
    const { left, top, width: wide } = part.getBoundingClientRect();
    const at = (y: number): Touch => new Touch({ identifier: 1, target: part, clientX: left + wide / 2, clientY: y });
    const say = (type: string, y: number): void => {
      const touches = type === 'touchend' ? [] : [at(y)];
      const about = { touches, targetTouches: touches, changedTouches: [at(y)], bubbles: true, cancelable: true };
      part.dispatchEvent(new TouchEvent(type, about));
    };
    say('touchstart', top + 5);
    for (let step = 1; step <= 10; step += 1) {
      say('touchmove', top + 5 + (by * step) / 10);
      // oxlint-disable-next-line no-await-in-loop -- A finger needs time.
      await settle(16);
    }
    say('touchend', top + 5 + by);
  }

  // Safari on a Mac knows no `Touch`.
  test.skipIf(!('Touch' in window)).each([true, false])(
    'goes away under a finger only when people may dismiss it: %s',
    async (dismissible) => {
      await page.viewport(390, 700);
      const onOpenChange = vi.fn();
      await renderIn(
        design,
        <Drawer title="Meridiaan" defaultOpen dismissible={dismissible} onOpenChange={onOpenChange}>
          Built in 2014
        </Drawer>,
      );
      await expect.poll(() => slots('drawer').length).toBe(1);
      await settle();
      await pull(slot('drawer-title'), 500);
      if (dismissible) await closed();
      else await settle(300);
      expect(slots('drawer')).toHaveLength(dismissible ? 0 : 1);
      expect(onOpenChange.mock.calls).toEqual(dismissible ? [[false]] : []);
    },
  );

  test('does not open the keys of a phone after a touch', async () => {
    await page.viewport(390, 700);
    const screen = await renderIn(design, drawer);
    const button = screen.getByRole('button', { name: 'Ship' }).element();
    for (const type of ['pointerdown', 'pointerup'])
      button.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true, cancelable: true }));
    button.dispatchEvent(
      new PointerEvent('click', { pointerType: 'touch', bubbles: true, cancelable: true, detail: 1 }),
    );
    await expect.element(page.getByRole('dialog', { name: 'Meridiaan' })).toBeVisible();
    await expect.poll(() => slot('drawer').contains(document.activeElement)).toBe(true);
    await settle();
    expect(document.activeElement!.matches('input')).toBe(false);
  });

  test('its buttons can be reached in a window that is hardly there', async () => {
    // A phone on its side, or 1280 px at 400%.
    await page.viewport(320, 256);
    await renderIn(
      design,
      <Drawer
        title={`${long} und Mannschaft`}
        description="Nur für Schiffe mit einer Genehmigung der Hafenverwaltung"
        defaultOpen
        footer={
          <>
            <DrawerClose>Zurücksetzen</DrawerClose>
            <DrawerClose variant="primary">Überfahrten anzeigen</DrawerClose>
          </>
        }
      >
        <TextField aria-label="Captain" />
      </Drawer>,
    );
    await expect.poll(() => slots('drawer').length).toBe(1);
    const show = page.getByRole('button', { name: 'Überfahrten anzeigen' });
    show.element().scrollIntoView({ block: 'nearest' });
    await expect.poll(() => isInSight(show.element())).toBe(true);
  });
});
