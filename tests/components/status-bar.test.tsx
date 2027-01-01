import { DesignProvider, Menu, MenuItem, StatusBar, StatusBarItem } from '@helico-tech/ui';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isInSight, pressTab, renderIn, slot, slots } from '../support/render';

describe.each(designs)('StatusBar in $id', (design) => {
  test('has facts that are no buttons, and items that are', async () => {
    const onClick = vi.fn();
    const screen = await renderIn(
      design,
      <StatusBar
        start={<StatusBarItem>214 customers</StatusBarItem>}
        end={
          <>
            <StatusBarItem onClick={onClick}>Line 12</StatusBarItem>
            <Menu trigger={<StatusBarItem>English</StatusBarItem>}>
              <MenuItem>German</MenuItem>
            </Menu>
          </>
        }
      />,
    );
    await expect.element(screen.getByRole('group', { name: 'Status' })).toBeVisible();
    expect(slots('status-bar-item')[0]!.tagName).toBe('SPAN');
    await screen.getByRole('button', { name: 'Line 12' }).click();
    expect(onClick).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'English' }).click();
    await expect.element(screen.getByRole('menuitem', { name: 'German' })).toBeVisible();
  });

  test('leaves out as a whole what has no room, and shows it when the keys come to it', async () => {
    const facts = ['Verbunden', 'Zweihundertvierzehn Kundinnen', 'Drei Überfahrten verspätet', 'Eine fehlgeschlagen'];
    await renderIn(
      design,
      <div style={{ width: 320 }}>
        <StatusBar
          start={facts.map((fact) => (
            <StatusBarItem key={fact} onClick={() => undefined}>
              {fact}
            </StatusBarItem>
          ))}
        />
      </div>,
    );
    const bar = slot('status-bar').getBoundingClientRect();
    const [first, , , last] = slots('status-bar-item');
    const seen = (item: HTMLElement): 'cut' | 'no' | 'yes' => {
      const { top, bottom, right } = item.getBoundingClientRect();
      if (top >= bar.bottom - 1 || bottom <= bar.top + 1) return 'no';
      return top >= bar.top - 1 && bottom <= bar.bottom + 1 && right <= bar.right + 1 ? 'yes' : 'cut';
    };
    expect(seen(first!)).toBe('yes');
    expect(slots('status-bar-item').map(seen)).not.toContain('cut');
    expect(seen(last!)).toBe('no');
    // Not from the top of the page: after another test the browser goes on where the focus was.
    first!.focus();
    await pressTab();
    await pressTab();
    await pressTab();
    expect(document.activeElement).toBe(last);
    expect(isInSight(last!)).toBe(true);
    last!.blur();
    expect(seen(first!)).toBe('yes');
  });

  test('ends one fact that is wider than the bar with dots', async () => {
    await renderIn(
      design,
      <div style={{ width: 160 }}>
        <StatusBar start={<StatusBarItem>Donaudampfschifffahrtsgesellschaftskapitän an Bord</StatusBarItem>} />
      </div>,
    );
    const item = slot('status-bar-item');
    expect(item.getBoundingClientRect().right).toBeLessThanOrEqual(161);
    const words = item.lastElementChild as HTMLElement;
    expect(getComputedStyle(words).textOverflow).toBe('ellipsis');
    expect(words.scrollWidth).toBeGreaterThan(words.clientWidth);
  });
});

describe('StatusBar', () => {
  const plain = designs.at(-1)!;

  test('passes on what the app gives, and says what is off', async () => {
    const [ref, itemRef, factRef, onClick, onKeyDown] = [vi.fn(), vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    const screen = await renderIn(
      plain,
      <StatusBar
        label="About the list"
        ref={ref}
        id="bar"
        start={
          <StatusBarItem ref={factRef} tone="danger" icon={<svg />} title="More" id="fact">
            1 failed
          </StatusBarItem>
        }
        end={
          <StatusBarItem
            ref={itemRef}
            tone="warning"
            onClick={onClick}
            onKeyDown={onKeyDown}
            disabled
            aria-label="Printer"
          >
            No printer
          </StatusBarItem>
        }
      />,
    );
    const bar = screen.getByRole('group', { name: 'About the list' }).element();
    expect(ref).toHaveBeenCalledWith(bar);
    expect(bar.id).toBe('bar');
    const [fact, off] = slots('status-bar-item');
    expect(factRef).toHaveBeenCalledWith(fact);
    expect(fact).toMatchObject({ id: 'fact', title: 'More', textContent: '1 failed' });
    expect(fact!.dataset).toMatchObject({ tone: 'danger' });
    expect(fact!.dataset['pressable']).toBeUndefined();
    expect(slot('status-bar-icon').getAttribute('aria-hidden')).toBe('true');
    expect(itemRef).toHaveBeenCalledWith(off);
    expect(off!.dataset).toMatchObject({ tone: 'warning', pressable: '', disabled: '' });
    // People can come to it and hear that it is off.
    await pressTab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Printer' }).element());
    await userEvent.keyboard('{Enter}');
    await screen.getByRole('button', { name: 'Printer' }).click({ force: true });
    expect(onClick).not.toHaveBeenCalled();
  });

  test('has only the sides with something in them, and no style from a server', () => {
    const html = renderToString(
      <DesignProvider design={plain}>
        <StatusBar end={<StatusBarItem>Line 12</StatusBarItem>} />
      </DesignProvider>,
    );
    expect(html).toContain('status-bar-end');
    expect(html).not.toContain('status-bar-start');
    expect(html).not.toMatch(/data-slot="status[^>]*style=/);
  });
});
