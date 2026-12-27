import { Code, CodeBlock } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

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
});
