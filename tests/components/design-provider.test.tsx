import {
  AppShell,
  Button,
  type DesignDefinition,
  DesignProvider,
  Dialog,
  FormattedNumber,
  NumberField,
  RelativeTime,
  Select,
  Slider,
  Text,
  TextField,
  Toolbar,
  ToolbarButton,
  Tooltip,
  useResolvedTokens,
} from '@helico-tech/ui';
import type * as React from 'react';
import { describe, expect, test } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { packagedDesigns } from '../support/designs';
import { plain } from '../support/plain-design';
import { openPopups, pressTab, renderIn, slot, slots } from '../support/render';

const ports = [
  { value: 'veldhaven', label: 'Veldhaven' },
  { value: 'sundholm', label: 'Sundholm' },
];
const looksOf = (element: Element | null): Record<string, string> => {
  if (!element) throw new Error('Nothing to look at.');
  return Object.fromEntries(
    [...getComputedStyle(element)]
      // Private variables of the outer design are inherited, which does no harm: only what they do counts.
      .filter((name) => !name.startsWith('--'))
      .map((name) => [name, getComputedStyle(element).getPropertyValue(name)]),
  );
};
/** What a time in the tokens is worth on this element. The browser does the sum, whatever its unit. */
const secondsOf = (element: Element, token: string): number => {
  const probe = document.createElement('i');
  probe.style.transitionDuration = `var(--ui-${token})`;
  element.append(probe);
  const seconds = Number.parseFloat(getComputedStyle(probe).transitionDuration);
  probe.remove();
  return seconds;
};
const pairs = packagedDesigns.flatMap((outer) =>
  packagedDesigns.filter((inner) => inner !== outer).map((inner) => ({ outer, inner })),
);

test('there are designs to compare', () => {
  expect(packagedDesigns.map(({ id }) => id)).toEqual(expect.arrayContaining(['cupertino', 'switchyard']));
});

describe.each(pairs)('$inner.id inside $outer.id', ({ outer, inner }) => {
  const sample = (
    <>
      <Button variant="primary">Save</Button>
      <TextField aria-label="Ship" defaultValue="Tij" />
      <Text variant="caption" tone="secondary">
        Leaves at 23:10
      </Text>
    </>
  );
  const sampleLooks = (root: Element | null): Record<string, string>[] =>
    ['button', 'button-label', 'field-frame', 'text-field-input', 'text'].map((name) =>
      looksOf(root?.querySelector(`[data-slot="${name}"]`) ?? null),
    );

  test('looks exactly as it does alone, two levels deep too', async () => {
    const alone = await render(
      <DesignProvider design={inner} style={{ width: 400 }} className="alone">
        {sample}
      </DesignProvider>,
    );
    const expected = sampleLooks(document.querySelector('.alone'));
    await alone.unmount();
    await render(
      <DesignProvider design={outer}>
        <DesignProvider design={inner} style={{ width: 400 }} className="nested">
          {sample}
          <DesignProvider design={outer}>
            <DesignProvider design={inner} style={{ width: 400 }} className="deep">
              {sample}
            </DesignProvider>
          </DesignProvider>
        </DesignProvider>
      </DesignProvider>,
    );
    expect(sampleLooks(document.querySelector('.nested'))).toEqual(expected);
    expect(sampleLooks(document.querySelector('.deep'))).toEqual(expected);
  });

  test('its popups keep its look, although they are mounted outside', async () => {
    const screen = await render(
      <DesignProvider design={outer}>
        <DesignProvider design={inner} scheme="dark">
          <Select aria-label="Port" items={ports} defaultValue="sundholm" />
        </DesignProvider>
      </DesignProvider>,
    );
    await screen.getByRole('combobox').click();
    await expect.poll(openPopups).toBe(1);
    const scope = slot('select-popup').closest<HTMLElement>('[data-design]');
    expect(scope?.dataset['slot']).toBe('portal-scope');
    expect(scope?.dataset['design']).toBe(inner.id);
    expect(scope?.dataset['scheme']).toBe('dark');
    expect(getComputedStyle(slot('select-popup')).colorScheme).toBe('dark');
  });

  test('a dialog of the outer design can contain the inner one with its own layers', async () => {
    const screen = await render(
      <DesignProvider design={outer}>
        <Dialog title="Preview" trigger={<Button>Open</Button>}>
          <DesignProvider design={inner}>
            <Select aria-label="Port" items={ports} defaultValue="veldhaven" />
          </DesignProvider>
        </Dialog>
      </DesignProvider>,
    );
    await screen.getByRole('button', { name: 'Open' }).click();
    await screen.getByRole('combobox').click();
    // It must be on top of the dialog, so a real press on it has to arrive.
    await screen.getByRole('option', { name: 'Sundholm' }).click();
    await expect.element(screen.getByRole('combobox')).toHaveTextContent('Sundholm');
    expect(slots('dialog')).toHaveLength(1);
    expect(slot('dialog').closest<HTMLElement>('[data-design]')?.dataset['design']).toBe(outer.id);
  });
});

describe.each([...packagedDesigns, plain])('Provider of $id', (design) => {
  const color = (element: Element | null): string => looksOf(element)['color'] ?? '';

  test('passes on its settings, and a nested one changes only what it names', async () => {
    await render(
      <DesignProvider
        design={design}
        scheme="dark"
        density="compact"
        accent="teal"
        direction="rtl"
        transparency="reduced"
      >
        <DesignProvider accent="pink" className="inner">
          x
        </DesignProvider>
      </DesignProvider>,
    );
    const inner = document.querySelector<HTMLElement>('.inner');
    expect(inner?.dir).toBe('rtl');
    expect(Object.fromEntries(Object.entries(inner?.dataset ?? {}))).toMatchObject({
      design: design.id,
      scheme: 'dark',
      density: 'compact',
      accent: 'pink',
      transparency: 'reduced',
    });
    // It keeps the ground, so it must not paint over what is behind it.
    expect(inner?.dataset['painted']).toBeUndefined();
  });

  test('follows the operating system, and a scope can go its own way', async () => {
    const screen = await render(
      <DesignProvider design={design} root>
        <Text className="follows">a</Text>
        <DesignProvider scheme="light">
          <Text className="light">b</Text>
          <DesignProvider scheme="dark">
            <Text className="dark">c</Text>
          </DesignProvider>
        </DesignProvider>
      </DesignProvider>,
    );
    const at = (name: string): string => color(document.querySelector(`.${name}`));
    expect(at('follows')).toBe(at('light'));
    expect(at('dark')).not.toBe(at('light'));
    await commands.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(() => at('follows')).toBe(at('dark'));
    expect(at('light')).not.toBe(at('dark'));
    expect(document.documentElement.dataset['design']).toBe(design.id);
    await screen.unmount();
    expect(document.documentElement.dataset['design']).toBeUndefined();
  });

  test('keeps layers inside a contained preview', async () => {
    const screen = await render(
      <DesignProvider design={design}>
        <DesignProvider contained style={{ width: 500, height: 400, marginLeft: 100 }} className="preview">
          <Dialog title="Edit" trigger={<Button>Open</Button>}>
            Text
          </Dialog>
        </DesignProvider>
      </DesignProvider>,
    );
    await screen.getByRole('button', { name: 'Open' }).click();
    await expect.element(screen.getByRole('dialog')).toBeVisible();
    const frame = document.querySelector('.preview')?.getBoundingClientRect();
    const backdrop = slot('dialog-backdrop').getBoundingClientRect();
    expect(backdrop.left).toBeGreaterThanOrEqual(frame?.left ?? Infinity);
    expect(backdrop.right).toBeLessThanOrEqual(frame?.right ?? 0);
    expect(backdrop.bottom).toBeLessThanOrEqual(frame?.bottom ?? 0);
  });

  test('gives popups of a nested scope its own direction', async () => {
    const screen = await render(
      <DesignProvider design={design}>
        <DesignProvider direction="rtl">
          <Select aria-label="Port" items={ports} defaultValue="sundholm" />
        </DesignProvider>
      </DesignProvider>,
    );
    await screen.getByRole('combobox').click();
    await expect.poll(openPopups).toBe(1);
    expect(getComputedStyle(slot('select-popup')).direction).toBe('rtl');
  });

  test('uses the words of the app', async () => {
    const screen = await renderIn(design, <TextField type="search" aria-label="Zoek" defaultValue="Tij" />, {
      strings: { clear: 'Wissen' },
    });
    await expect.element(screen.getByRole('button', { name: 'Wissen' })).toBeInTheDocument();
  });
});

describe.each(packagedDesigns)('System settings in $id', (design) => {
  const longest = (): number => {
    const seconds = (list: string): number => Math.max(...list.split(',').map(Number.parseFloat));
    return Math.max(
      ...[...document.querySelectorAll('[data-slot]')].map((element) => {
        const style = getComputedStyle(element);
        return Math.max(seconds(style.transitionDuration), seconds(style.animationDuration));
      }),
    );
  };

  /** The longest time in the tokens of the design, in seconds. Read with movement allowed. */
  const slowest = (): number =>
    Math.max(...['fast', 'base', 'slow'].map((name) => secondsOf(slot('dialog'), `duration-${name}`)));

  test('the focus stays visible with the colours of the system', async () => {
    const screen = await renderIn(design, <Button>Save</Button>);
    await commands.emulateMedia({ forcedColors: 'active' });
    expect(matchMedia('(forced-colors: active)').matches).toBe(true);
    await pressTab();
    await expect.element(screen.getByRole('button')).toHaveFocus();
    const { outlineStyle, outlineWidth } = getComputedStyle(slot('button'));
    expect(outlineStyle).not.toBe('none');
    expect(Number.parseFloat(outlineWidth)).toBeGreaterThanOrEqual(1);
  });

  test.each(['icon', 'label'] as const)(
    'with the colours of the system the main action does not look like something that is on, %s',
    async (display) => {
      await commands.emulateMedia({ forcedColors: 'active' });
      const icon = <svg viewBox="0 0 24 24" />;
      const screen = await renderIn(
        design,
        <Toolbar label="Crossing" display={display}>
          <ToolbarButton icon={icon} pressed>
            Follow
          </ToolbarButton>
          <ToolbarButton icon={icon} primary>
            Add crossing
          </ToolbarButton>
        </Toolbar>,
      );
      const ground = (name: string): string =>
        getComputedStyle(screen.getByRole('button', { name }).element()).backgroundColor;
      expect(ground('Add crossing')).not.toBe(ground('Follow'));
    },
  );

  test('movement stops when the user asked for less of it, except the spinner', async () => {
    const screen = await renderIn(
      design,
      <>
        <Dialog title="Edit" trigger={<Button>Open</Button>}>
          <TextField aria-label="Ship" />
        </Dialog>
        <Tooltip content="Help" defaultOpen>
          <Button>Help</Button>
        </Tooltip>
      </>,
    );
    await screen.getByRole('button', { name: 'Open' }).click();
    await expect.element(screen.getByRole('dialog')).toBeVisible();
    const withLess = longest();
    // Short fades are fine: they do not move.
    expect(withLess).toBeLessThanOrEqual(0.1);
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
    if (slowest() > 0) {
      await expect.poll(longest).toBeGreaterThan(0.05);
      expect(withLess).toBeLessThan(longest());
    } else {
      // A design in which nothing ever moves has nothing to stop, and then nothing may move in either setting.
      expect(withLess).toBe(0);
      expect(longest()).toBe(0);
    }
  });
});

test('ui alone, without a provider, says what is missing', async () => {
  await expect(render(<TextField aria-label="Ship" />)).rejects.toThrow('need a <DesignProvider design={...}>');
});

test('sizes that components read follow the settings', async () => {
  function Widths(): React.ReactElement {
    const sizes = useResolvedTokens(['sidebar-width']);
    return <output>{sizes?.['sidebar-width']}</output>;
  }
  const at = (design: DesignDefinition): React.ReactElement => (
    <DesignProvider design={design}>
      <Widths />
    </DesignProvider>
  );
  const width = (): number => Number(document.querySelector('output')?.textContent);
  const real = (): number => {
    const probe = document.createElement('div');
    probe.style.width = 'var(--ui-sidebar-width)';
    document.querySelector('output')?.append(probe);
    const { width: measured } = probe.getBoundingClientRect();
    probe.remove();
    return measured;
  };
  const screen = await render(at(plain));
  await expect.poll(width).toBe(200);
  for (const design of packagedDesigns) {
    // oxlint-disable-next-line no-await-in-loop -- One design after the other.
    await screen.rerender(at(design));
    // oxlint-disable-next-line no-await-in-loop
    await expect.poll(width).toBe(real());
    expect(width()).not.toBe(200);
  }
});

test.each(packagedDesigns)('useResolvedTokens follows the settings of the computer in $id', async (design) => {
  function Paint(): React.ReactElement {
    const tokens = useResolvedTokens(['color-text', 'duration-fast']);
    return <output>{tokens ? `${tokens['color-text']} ${tokens['duration-fast'] > 0}` : ''}</output>;
  }
  const text = (): string => document.querySelector('output')?.textContent ?? '';
  await render(
    <DesignProvider design={design} root>
      <Paint />
    </DesignProvider>,
  );
  await expect.poll(text).toMatch(/ false$/);
  const light = text();
  await commands.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(text).not.toBe(light);
  const dark = text();
  await commands.emulateMedia({ reducedMotion: 'no-preference' });
  // Some designs never move. The tokens say so, and the hook has to say the same.
  const moves = secondsOf(document.documentElement, 'duration-fast') > 0;
  await expect.poll(text).toBe(moves ? dark.replace('false', 'true') : dark);
  await commands.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await expect.poll(text).toBe(light);
});

test('nothing adds a <style> element, which a strict policy would block', async () => {
  const screen = await render(
    <DesignProvider design={plain}>
      <Select aria-label="Port" items={ports} defaultValue="sundholm" />
    </DesignProvider>,
  );
  await screen.getByRole('combobox').click();
  await expect.poll(openPopups).toBe(1);
  // React moves it to the head and leaves it there, so an earlier test in this file may have added it. The CSS of the tests
  // themselves has no `data-precedence`.
  expect(document.querySelectorAll('style[data-precedence]')).toHaveLength(0);
});

test('two frames side by side each know their own width', async () => {
  await page.viewport(1200, 600);
  await render(
    <DesignProvider design={plain}>
      <div style={{ display: 'flex', height: 500 }}>
        {[390, 800].map((width) => (
          <DesignProvider key={width} contained style={{ width, flex: 'none' }}>
            <AppShell product={{ name: 'Ferries' }} title="Departures" sidebar={<nav aria-label="Main">Ships</nav>}>
              x
            </AppShell>
          </DesignProvider>
        ))}
      </div>
    </DesignProvider>,
  );
  await expect
    .poll(() => slots('app-shell').map((shell) => shell.dataset['narrow'] !== undefined))
    .toEqual([true, false]);
  await userEvent.keyboard('{Escape}');
});

test('the language and the zone reach every number and time inside, until a part says another', async () => {
  const facts = (
    <>
      <FormattedNumber value={1234.5} />
      <RelativeTime date={0} mode="date" format={{ timeStyle: 'short' }} />
    </>
  );
  const screen = await render(
    <DesignProvider design={plain} locale="de-DE" timeZone="Asia/Tokyo">
      {facts}
      <NumberField aria-label="Load" defaultValue={1234.5} />
      <Slider aria-label="Speed" defaultValue={1234.5} max={2000} step={0.5} showValue />
      <DesignProvider scheme="dark">{facts}</DesignProvider>
      <DesignProvider locale="en-GB" timeZone="UTC">
        {facts}
      </DesignProvider>
    </DesignProvider>,
  );
  expect(slots('formatted-number').map((number) => number.textContent)).toEqual(['1.234,5', '1.234,5', '1,234.5']);
  expect(slots('relative-time').map((time) => time.textContent)).toEqual(['09:00', '09:00', '00:00']);
  await expect.element(screen.getByRole('textbox', { name: 'Load' })).toHaveValue('1.234,5');
  await expect.element(screen.getByText('1.234,5').last()).toBeVisible();
});
