import { Code, CodeBlock } from '@helico-tech/ui';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(designs)('Code in $id', (design) => {
  test('scrolls a long line in its own box, also for the keyboard', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <CodeBlock code={'tide '.repeat(100)} title="tide.log" />
      </div>,
      { direction: 'rtl' },
    );
    const body = slot('code-block-body');
    expect(body.scrollWidth).toBeGreaterThan(body.clientWidth);
    await expect.poll(() => body.tabIndex).toBe(0);
    expect(getComputedStyle(body).direction).toBe('ltr');
    expect(slot('code-block').getBoundingClientRect().width).toBeLessThanOrEqual(300);
  });

  test('copies the text as it is, also when it is shown with colours', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const screen = await renderIn(
      design,
      <CodeBlock code="tide --port skarholm" id="run" aria-label="Command">
        <b>tide</b> --port skarholm
      </CodeBlock>,
    );
    expect(slot('code-block').id).toBe('run');
    expect(slot('code-block').getAttribute('aria-label')).toBe('Command');
    expect(slot('code-block-text').querySelector('b')).not.toBeNull();
    await screen.getByRole('button', { name: 'Copy' }).click();
    expect(write).toHaveBeenCalledWith('tide --port skarholm');
  });

  test('has the button beside a long line and not on it, and shows the whole title', async () => {
    const title = 'betriebsgenehmigung/donaudampfschifffahrt/liegeplatzverlegung.log';
    const screen = await renderIn(
      design,
      <div style={{ inlineSize: 288 }}>
        <CodeBlock code={'tide '.repeat(100)} />
      </div>,
    );
    const isApart = (one: Element, other: Element): boolean => {
      const [a, b] = [one.getBoundingClientRect(), other.getBoundingClientRect()];
      return a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;
    };
    expect(isApart(slot('copy-button'), slot('code-block-body'))).toBe(true);
    await screen.unmount();
    await renderIn(
      design,
      <div style={{ inlineSize: 288 }}>
        <CodeBlock code="tide" title={title} />
      </div>,
    );
    const shown = slot('code-block-title');
    expect(shown.scrollWidth).toBeLessThanOrEqual(shown.clientWidth + 1);
    expect(isApart(shown, slot('copy-button'))).toBe(true);
    expect(slot('copy-button').getBoundingClientRect().right).toBeLessThanOrEqual(
      slot('code-block').getBoundingClientRect().right + 1,
    );
  });

  test('stays from left to right in a sentence that does not, and takes attributes', async () => {
    const ref = vi.fn();
    await renderIn(
      design,
      <p>
        اكتب{' '}
        <Code ref={ref} id="port" translate="no">
          --port
        </Code>{' '}
        أولا
      </p>,
      { direction: 'rtl' },
    );
    expect(ref).toHaveBeenCalledWith(slot('code'));
    expect([slot('code').id, slot('code').getAttribute('translate')]).toEqual(['port', 'no']);
    const letter = (index: number): number => {
      const range = document.createRange();
      range.setStart(slot('code').firstChild!, index);
      range.setEnd(slot('code').firstChild!, index + 1);
      return range.getBoundingClientRect().left;
    };
    // The dashes are at the left of the letters.
    expect(letter(0)).toBeLessThan(letter(2));
  });

  test('wraps when people ask for it, and has no button for what nobody copies', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <Code>tide</Code>
        <CodeBlock code={'tide '.repeat(100)} wrap copyable={false} />
      </div>,
    );
    const body = slot('code-block-body');
    expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth + 1);
    expect(slots('copy-button')).toHaveLength(0);
    expect(slots('code-block-header')).toHaveLength(0);
  });

  test('says where a long line goes on', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <CodeBlock code={'tide '.repeat(100)} />
        <CodeBlock code="tide" />
      </div>,
    );
    const bodies = slots('code-block-body');
    const ends = (): string[] =>
      bodies.map((body) => ['start', 'end'].filter((end) => body.hasAttribute(`data-overflow-${end}`)).join(' '));
    await expect.poll(ends).toEqual(['end', '']);
    if (packagedDesigns.includes(design)) expect(getComputedStyle(bodies[0]!).maskImage).not.toBe('none');
    expect(getComputedStyle(bodies[1]!).maskImage).toBe('none');
    bodies[0]!.scrollLeft = 50;
    await expect.poll(ends).toEqual(['start end', '']);
    bodies[0]!.scrollLeft = 99_999;
    await expect.poll(ends).toEqual(['start', '']);
  });
});
