import { Accordion, Button, Collapsible } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { isShown, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';

describe.each(designs)('Collapsible in $id', (design) => {
  test('opens and closes, and its action does neither', async () => {
    const [onOpenChange, onAdd] = [vi.fn(), vi.fn()];
    const screen = await renderIn(
      design,
      <Collapsible title="Load" level={3} actions={<Button onClick={onAdd}>Add</Button>} onOpenChange={onOpenChange}>
        512 people
      </Collapsible>,
    );
    // The heading is called "Load", and not "Load Add".
    await expect.element(screen.getByRole('heading', { level: 3, name: 'Load', exact: true })).toBeVisible();
    await screen.getByRole('button', { name: 'Add' }).click();
    expect(onAdd).toHaveBeenCalledOnce();
    expect(onOpenChange).not.toHaveBeenCalled();
    const trigger = screen.getByRole('button', { name: 'Load' });
    await trigger.click();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect.element(screen.getByText('512 people')).toBeVisible();
    await trigger.click();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await expect.poll(() => isShown(screen.getByText('512 people'))).toBe(false);
  });

  test('the browser can find words in a closed one, and it takes no room', async () => {
    await renderIn(design, <Collapsible title="Load">512 people</Collapsible>);
    expect(slot('collapsible-panel').getBoundingClientRect().height).toBe(0);
    if ('onbeforematch' in window) {
      expect(slot('collapsible-panel').getAttribute('hidden')).toBe('until-found');
      expect(getComputedStyle(slot('collapsible-panel')).contentVisibility).toBe('hidden');
    }
  });

  test('the keyboard opens it, and skips what is in a closed one', async () => {
    const screen = await renderIn(
      design,
      <>
        <Collapsible title="Load" actions={<Button>Add</Button>}>
          <Button>Weigh</Button>
        </Collapsible>
        <Button>After</Button>
      </>,
    );
    const focused = async (): Promise<string | null> => {
      await pressTab();
      return document.activeElement!.textContent;
    };
    expect([await focused(), await focused(), await focused()]).toEqual(['Load', 'Add', 'After']);
    const trigger = screen.getByRole('button', { name: 'Load' });
    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    expect([await focused(), await focused()]).toEqual(['Add', 'Weigh']);
    (trigger.element() as HTMLElement).focus();
    await userEvent.keyboard(' ');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('follows its parent, and opens when the browser finds a word in it', async () => {
    const onOpenChange = vi.fn();
    const load = (open: boolean): React.ReactElement => (
      <Collapsible title="Load" open={open} onOpenChange={onOpenChange}>
        512 people
      </Collapsible>
    );
    const screen = await renderAgainIn(design, load(false));
    const trigger = screen.getByRole('button', { name: 'Load' });
    await trigger.click();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    // The parent did not change it.
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    await screen.rerender(load(true));
    await expect.element(screen.getByText('512 people')).toBeVisible();
    await screen.rerender(load(false));
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    if ('onbeforematch' in window) {
      await settle();
      slot('collapsible-panel').dispatchEvent(new Event('beforematch', { bubbles: true }));
      expect(onOpenChange).toHaveBeenCalledTimes(2);
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
    }
  });

  test('its props arrive, it can be off, and 0 is a count', async () => {
    const [ref, onOpenChange] = [React.createRef<HTMLDivElement>(), vi.fn()];
    const screen = await renderIn(
      design,
      <Collapsible ref={ref} id="crew" title="Crew" meta={0} defaultOpen disabled onOpenChange={onOpenChange}>
        Nobody
      </Collapsible>,
    );
    expect(ref.current).toBe(slot('collapsible'));
    expect(ref.current!.id).toBe('crew');
    expect(slot('collapsible-meta').textContent).toBe('0');
    await expect.element(screen.getByText('Nobody')).toBeVisible();
    await screen.getByRole('button', { name: /^Crew/ }).click({ force: true });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('long words leave room for each other, and nothing goes over the edge', async () => {
    const word = 'Fahrgastinformationsanlagensteuerung';
    await renderIn(
      design,
      <div style={{ width: 240 }}>
        <Collapsible title={word} meta={word} actions={<Button size="sm">Ändern</Button>} defaultOpen>
          {word}
        </Collapsible>
      </div>,
    );
    expect(slot('collapsible').scrollWidth).toBeLessThanOrEqual(241);
    expect(slot('collapsible-title').getBoundingClientRect().width).toBeGreaterThan(30);
    expect(slot('button-label').scrollWidth).toBeLessThanOrEqual(slot('button-label').clientWidth + 1);
  });

  test('from right to left it is the mirror image, and its arrow points down when it is open', async () => {
    await renderIn(
      design,
      <>
        <Collapsible title="Closed" meta="2">
          One
        </Collapsible>
        <Collapsible title="Open" meta="2" defaultOpen>
          Two
        </Collapsible>
      </>,
      { direction: 'rtl' },
    );
    const [title, meta] = ['collapsible-title', 'collapsible-meta'].map((name) =>
      slots(name)[0]!.getBoundingClientRect(),
    );
    expect(meta!.right).toBeLessThanOrEqual(title!.left + 1);
    /** Where the glyph `>` points to, after all that turns or mirrors it. */
    const points = slots('collapsible-icon').map((icon) => {
      const tip = new DOMPoint(1, 0);
      let end = tip;
      for (let part: Element | null = icon.querySelector('[data-icon]'); part && part !== icon.parentElement;) {
        const { rotate, scale } = getComputedStyle(part);
        const [x = 1, y = x] = scale === 'none' ? [] : scale.split(' ').map(Number);
        const matrix = new DOMMatrix().rotate(rotate === 'none' ? 0 : Number.parseFloat(rotate)).scale(x, y);
        end = matrix.transformPoint(end);
        part = part.parentElement;
      }
      return [Math.round(end.x), Math.round(end.y)].map((number) => number + 0);
    });
    expect(points).toEqual([
      [-1, 0],
      [0, 1],
    ]);
  });

  test.each([288, 256])('plain words without a space break in it at %d px', async (width) => {
    const words = [
      'Fahrgastinformationsanlagen'.repeat(4),
      'https://harbour.example/logs/2026-12-26/veldhaven-sundholm?ship=zilvermeeuw',
    ];
    await renderIn(
      design,
      <div style={{ width }}>
        {words.map((text) => (
          <Collapsible key={text} title="Log" defaultOpen>
            {text}
          </Collapsible>
        ))}
        <Accordion
          items={words.map((text) => ({ value: text, title: 'Log', content: text }))}
          multiple
          defaultValue={words}
        />
      </div>,
    );
    const range = document.createRange();
    for (const content of slots('collapsible-content')) {
      range.selectNodeContents(content);
      expect(range.getBoundingClientRect().right).toBeLessThanOrEqual(content.getBoundingClientRect().right + 0.5);
    }
    expect(slots('collapsible-panel').map((panel) => panel.scrollWidth - panel.clientWidth)).toEqual([0, 0, 0, 0]);
  });
});
