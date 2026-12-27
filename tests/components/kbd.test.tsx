import { Button, DesignProvider, Kbd, Tooltip } from '@helico-tech/ui';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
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

  test('passes on size and what the app gives', async () => {
    const ref = vi.fn();
    await renderIn(design, <Kbd ref={ref} keys="K" size="sm" id="find" data-test="yes" />);
    expect(ref).toHaveBeenCalledWith(slot('kbd'));
    expect(slot('kbd').dataset).toMatchObject({ size: 'sm', test: 'yes' });
    expect(slot('kbd').id).toBe('find');
    expect(slot('kbd').hasAttribute('data-waiting')).toBe(false);
  });

  test.each([
    ['Alt+Enter', 'apple', ['⌥', '↩'], 'Wahltaste Eingabe'],
    ['Alt+Enter', 'other', ['Alt', 'Eingabe'], 'Alt Eingabe'],
    ['Mod++', 'other', ['Strg', '+'], 'Strg +'],
    ['?', 'other', ['?'], '?'],
    ['Ctrl+C', 'apple', ['Ctrl', 'C'], 'Ctrl C'],
  ] as const)('shows %s in the language of the app on %s', async (keys, platform, caps, spoken) => {
    await renderIn(design, <Kbd keys={keys} />, {
      platform,
      strings: { keyControl: 'Strg', keyEnter: 'Eingabe', keyOption: 'Wahltaste' },
    });
    expect(slots('kbd-key').map((key) => key.textContent)).toEqual(caps);
    expect(slot('kbd').querySelector('[data-visually-hidden]')!.textContent).toBe(spoken);
  });

  test('stands from left to right, also in a text from right to left', async () => {
    // Signs have no direction of their own, as words such as Ctrl have.
    await renderIn(design, <Kbd keys="Mod+Shift+P" />, { platform: 'apple', direction: 'rtl' });
    const places = slots('kbd-key').map((key) => key.getBoundingClientRect().left);
    expect(places).toEqual(places.toSorted((a, b) => a - b));
    expect(new Set(slots('kbd-key').map((key) => Math.round(key.getBoundingClientRect().top))).size).toBe(1);
  });

  test('shows the keys of the browser when React starts on the HTML of a server', async () => {
    const app = (
      <DesignProvider design={design}>
        <Kbd keys="Mod+K" />
      </DesignProvider>
    );
    const container = document.createElement('div');
    document.body.append(container);
    container.innerHTML = renderToString(app);
    // The place is there, and nobody sees the wrong keys in it.
    expect(getComputedStyle(slot('kbd')).visibility).toBe('hidden');
    expect(slot('kbd').getBoundingClientRect().width).toBeGreaterThan(0);
    const root = hydrateRoot(container, app);
    await expect.poll(() => slot('kbd').hasAttribute('data-waiting')).toBe(false);
    expect(slots('kbd-key')[0]!.textContent).toBe(/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl');
    root.unmount();
    container.remove();
  });
});
