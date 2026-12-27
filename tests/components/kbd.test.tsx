import { Button, Kbd, Tooltip } from '@helico-tech/ui';
import { renderToString } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { DesignProvider } from '@helico-tech/ui';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('Kbd in $id', (design) => {
  test.each([
    ['apple', ['⇧', '⌘', 'P'], 'Shift Command P'],
    ['other', ['Ctrl', 'Shift', 'P'], 'Ctrl Shift P'],
  ] as const)('shows and says the keys of %s', async (platform, caps, spoken) => {
    await renderIn(design, <Kbd keys="Mod+Shift+P" />, { platform });
    expect(slots('kbd-key').map((key) => key.textContent)).toEqual(caps);
    expect(slot('kbd').querySelector('[data-visually-hidden]')!.textContent).toBe(spoken);
  });

  test('shows the same keys in a tooltip', async () => {
    await renderIn(
      design,
      <Tooltip content="Print" shortcut="Mod+P" open>
        <Button>Print</Button>
      </Tooltip>,
      { platform: 'apple' },
    );
    await expect.poll(() => slots('tooltip-key').map((key) => key.textContent)).toEqual(['⌘', 'P']);
  });

  test('never shows the wrong keys in the HTML of a server', () => {
    const html = (platform?: 'apple'): string =>
      renderToString(
        <DesignProvider design={design} platform={platform}>
          <Kbd keys="Mod+K" />
        </DesignProvider>,
      );
    expect(html()).toContain('data-waiting');
    expect(html('apple')).not.toContain('data-waiting');
    expect(html('apple')).toContain('⌘');
  });
});
