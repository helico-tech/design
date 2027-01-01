import { Button, OverflowList } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn, settleSize, slot } from '../support/render';

const items = ['Norvik', 'Sundholm', 'Veldhaven', 'Tarnby', 'Springhaven'];

describe.each(designs)('OverflowList in $id', (design) => {
  test('centers a short item beside the overflow control and resets the popup list', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 160 }}>
        <OverflowList
          items={items}
          getKey={(item) => item}
          getName={(item) => item}
          renderItem={(item) => <span style={{ display: 'block', width: 80 }}>{item}</span>}
        />
      </div>,
    );
    await settleSize();
    const more = screen.getByRole('button', { name: /more/ });
    const row = slot('overflow-list').querySelector('[data-slot="overflow-list-item"]:not([data-offstage])')!;
    const a = row.getBoundingClientRect();
    const b = more.element().getBoundingClientRect();
    expect(Math.abs(a.top + a.height / 2 - b.top - b.height / 2)).toBeLessThanOrEqual(1);
    await more.click();
    const list = slot('overflow-list-popup').querySelector('ul')!;
    expect(getComputedStyle(list).listStyleType).toBe('none');
    expect(getComputedStyle(list).paddingInlineStart).toBe('0px');
  });
  test('focuses the matching visible action when an open popup no longer needs to fit', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 170 }}>
        <OverflowList
          items={items}
          getKey={(item) => item}
          getName={(item) => item}
          renderItem={(item) => <Button>{item}</Button>}
        />
      </div>,
    );
    await screen.getByRole('button', { name: /more/ }).click();
    const entry = screen.getByRole('dialog').getByRole('button', { name: items[3] });
    (entry.element() as HTMLElement).focus();
    slot('overflow-list').parentElement!.style.width = '750px';
    await expect.poll(() => screen.getByRole('dialog').query()).toBeNull();
    await expect.element(screen.getByRole('button', { name: items[3] })).toHaveFocus();
  });
  test('fits from the start in RTL and offers the whole list and a keyboard-accessible popup', async () => {
    await page.viewport(320, 600);
    const screen = await renderIn(
      design,
      <div style={{ width: 210 }}>
        <OverflowList
          from="start"
          items={items}
          getKey={(item) => item}
          getName={(item) => item}
          renderItem={(item) => <Button>{item}</Button>}
        />
      </div>,
      { direction: 'rtl' },
    );
    await settleSize();
    const list = slot('overflow-list');
    const hidden = list.querySelectorAll('[data-slot="overflow-list-item"][data-offstage]');
    expect(hidden.length).toBeGreaterThan(0);
    expect(list.querySelectorAll('[data-slot="overflow-list-item"]')).toHaveLength(items.length);
    expect(hidden[0]?.querySelector('[data-slot="overflow-list-name"]')?.textContent).toBe('Norvik');
    const trigger = screen.getByRole('button', { name: /^\d+ more$/ });
    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('dialog')).toBeVisible();
    await expect.element(screen.getByRole('dialog').getByRole('button', { name: 'Norvik' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(trigger).toHaveFocus();
  });

  test('fits two rows and gives items back when the available width grows', async () => {
    const screen = await renderIn(
      design,
      <div style={{ width: 110 }}>
        <OverflowList
          maxRows={2}
          items={items}
          getKey={(item) => item}
          getName={(item) => item}
          renderItem={(item) => <span style={{ display: 'block', width: 75 }}>{item}</span>}
        />
      </div>,
    );
    await settleSize();
    const list = slot('overflow-list');
    const visible = [...list.querySelectorAll<HTMLElement>('[data-slot="overflow-list-item"]:not([data-offstage])')];
    expect(visible.length).toBeGreaterThan(0);
    expect(new Set(visible.map((row) => row.offsetTop)).size).toBeLessThanOrEqual(2);
    const trigger = screen.getByRole('button', { name: /more/ });
    (trigger.element() as HTMLElement).focus();
    list.parentElement!.style.width = '500px';
    await settleSize();
    await expect.poll(() => list.querySelectorAll('[data-slot="overflow-list-item"][data-offstage]').length).toBe(0);
    expect(trigger.query()).toBeNull();
    await expect.poll(() => document.activeElement).toBe(list);
  });
});
