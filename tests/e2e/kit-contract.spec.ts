import { readFileSync } from 'node:fs';
import path from 'node:path';
import { stateSelectors } from '@helico-tech/design-build/check-designs';
import { designPackages } from '@helico-tech/design-build/paths';
import type { DesignDefinition } from '@helico-tech/ui';
import { chosenLooksTheSame, invisibleFocus, partsThatChange, type Toggle, visibleToggles } from './kit-looks';
import { components, designs, expect, open, test } from './showcase';

/** Parts of the app frame that a design never shows, such as the name of the app on a Mac. */
async function hiddenParts(design: string): Promise<string[]> {
  const module = (await import(`../../packages/design-${design}/dist/index.js`)) as Record<string, DesignDefinition>;
  const { regular, narrow } = module[design]!.options.appShell;
  return regular.omit?.filter((part) => narrow.omit?.includes(part)) ?? [];
}

/** What a design leaves out on purpose, with a reason next to it. */
function unstyled(design: string, component: string): string[] {
  const dir = designPackages().find(({ id }) => id === design)?.dir ?? '';
  const css = readFileSync(path.join(dir, 'src', `${component}.css`), 'utf8');
  // `slider-value invalid` is about one part in one state, and stays one name.
  return [...css.matchAll(/@unstyled\s+([\w-]+(?: [\w-]+)?):/g)].map(([, part = '']) => part);
}

/** The kit is what people look at to judge a design, so nothing of the contract may be missing from it. */
for (const design of designs) {
  for (const { name, slots, axes, states, attributes, optional, structural, everywhere } of components) {
    test(`${design}: the kit page of ${name} shows every slot, variant and state`, async ({ page }) => {
      await open(page, `/kit/${name}`, { design });
      const wanted = new Map<string, string>();
      const own = `:is(${slots.map((slot) => `[data-slot="${slot}"]`).join(', ')})`;
      const forced = new Set(['active', 'focus', 'hover']);
      const hidden = (await hiddenParts(design)).map((part) => `app-shell-${part}`);
      for (const slot of slots) {
        if (!hidden.some((part) => slot.startsWith(part))) wanted.set(`slot ${slot}`, `[data-slot="${slot}"]`);
      }
      for (const [axis, values] of Object.entries(axes)) {
        for (const value of values)
          wanted.set(`${axis} ${value}`, `${everywhere?.includes(axis) ? '' : own}[data-${axis}="${value}"]`);
      }
      for (const state of states) {
        const selectors = forced.has(state) ? [`[data-look="${state}"]`] : stateSelectors[state];
        wanted.set(`state ${state}`, selectors.map((selector) => `${own}${selector}, ${own} ${selector}`).join(', '));
      }
      // Some scenes press a button first, and Safari does little in a frame that is out of view.
      await expect(async () => {
        for (const frame of page.frames()) {
          // oxlint-disable-next-line no-await-in-loop
          if (frame.parentFrame()) await (await frame.frameElement()).scrollIntoViewIfNeeded();
          // oxlint-disable-next-line no-await-in-loop -- One frame after the other is quick enough.
          const found = await frame.evaluate(
            (entries) => entries.filter(([, selector]) => document.querySelector(selector)).map(([label]) => label),
            [...wanted],
          );
          for (const label of found) wanted.delete(label);
        }
        expect([...wanted.keys()], 'missing from the kit page').toEqual([]);
      }).toPass({ timeout: 5000 });
    });

    test(`${design}: with the colours of the system people can see what is chosen in ${name}`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'webkit', 'only Chromium paints with these colours');
      // Two pictures of everything that is chosen take most of the usual 30 seconds, also on a computer that does nothing
      // else. Every design in every other one has six times as many: 72 buttons.
      test.setTimeout(name === 'design-root' ? 240_000 : 90_000);
      await page.emulateMedia({ forcedColors: 'active' });
      await open(page, `/kit/${name}`, { design });
      const same: string[] = [];
      // oxlint-disable-next-line no-await-in-loop -- There is one page to take pictures of.
      for (const frame of page.frames()) same.push(...(await chosenLooksTheSame(page, frame)));
      expect(same, 'looks the same as without it').toEqual([]);
    });

    if (structural === true) continue;
    test(`${design}: each part of ${name} shows by itself that it is off, wrong or under the pointer`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'one engine is enough to find a rule that is not there');
      // As above: it looks at each part in each state.
      test.setTimeout(90_000);
      await open(page, `/kit/${name}`, { design });
      const known = (['invalid', 'disabled', 'hover', 'active'] as const).filter((state) => states.includes(state));
      const changed = new Set<string>();
      const same = new Set<string>();
      for (const frame of page.frames()) {
        // oxlint-disable-next-line no-await-in-loop -- There is one page to take pictures of.
        const parts = await partsThatChange(page, frame, slots, known);
        for (const part of parts.changed) changed.add(part);
        for (const part of parts.same) same.add(part);
      }
      // One frame may have what another does not.
      for (const part of changed) if (/ (hover|active)$/.test(part)) same.delete(part);
      const left = unstyled(design, name);
      const unexplained = [...same].filter(
        (part) => !left.some((one) => part === one || part.split(' ').includes(one)),
      );
      expect(unexplained, 'looks the same as without it').toEqual([]);
    });

    test(`${design}: people can see every variant, state and focus of ${name}`, async ({ page, browserName }) => {
      // Every cell of dozens of tables: to look at all of it once takes longer than the whole test of another component.
      const isLarge = name === 'data-table';
      if (isLarge) test.slow();
      const left = new Set(unstyled(design, name));
      const own = `:is(${slots.map((slot) => `[data-slot="${slot}"]`).join(', ')})`;
      const toggles: Toggle[] = [];
      for (const [axis, values] of Object.entries(axes)) {
        // Roles of other components and no variants: a menu and a popover may well have the same ground.
        if (everywhere?.includes(axis)) continue;
        // Each value looks different from each other one, and not only from the default.
        for (const [index, value] of values.entries()) {
          const attribute = `data-${axis}`;
          for (const other of values.slice(0, index)) {
            toggles.push({
              label: `${axis} ${value} and not ${other}`,
              selector: `${own}[${attribute}="${value}"]`,
              attribute,
              instead: other,
            });
          }
        }
      }
      for (const [attribute, values] of Object.entries(attributes ?? {})) {
        if (optional?.includes(attribute) || values.length > 0) continue;
        const selector = `[data-${attribute}]`;
        toggles.push({
          label: attribute,
          selector: `${own}${selector}, ${own} ${selector}`,
          attribute: `data-${attribute}`,
          instead: null,
        });
      }
      for (const state of states) {
        const forced = state === 'active' || state === 'focus' || state === 'hover';
        const selectors = forced
          ? [`[data-look="${state}"]`]
          : stateSelectors[state].filter((selector) => selector.startsWith('['));
        for (const selector of selectors) {
          toggles.push({
            label: `state ${state}`,
            selector: `${own}${selector}, ${own} ${selector}`,
            attribute: /data-[\w-]+/.exec(selector)?.[0] ?? '',
            instead: null,
          });
        }
      }
      const missing = new Set(
        toggles.map(({ label }) => label).filter((label) => !left.has(label.replace('state ', ''))),
      );

      await open(page, `/kit/${name}`, { design });
      // Transitions would still show the old look.
      const frames = page.frames();
      const checked = new Set<string>();
      await expect(async () => {
        for (const frame of frames) {
          // oxlint-disable-next-line no-await-in-loop
          if (frame.parentFrame()) await (await frame.frameElement()).scrollIntoViewIfNeeded();
          // oxlint-disable-next-line no-await-in-loop -- One frame after the other is quick enough.
          const seen = await visibleToggles(
            frame,
            toggles.filter(({ label }) => missing.has(label)),
          );
          for (const label of seen) missing.delete(label);
        }
        expect([...missing], 'looks the same as without it').toEqual([]);
      }).toPass({ timeout: isLarge ? 60_000 : 8000 });

      const hidden: string[] = [];
      for (const frame of frames) {
        // oxlint-disable-next-line no-await-in-loop
        const focus = await invisibleFocus(frame, slots);
        for (const slot of focus.checked) checked.add(slot);
        hidden.push(...focus.hidden);
      }
      expect(hidden, 'nobody can see where the focus is').toEqual([]);
      // Without anything to focus this says nothing, so a component with the state must have something.
      if (states.includes('focus') && browserName === 'chromium') {
        expect(checked.size, 'nothing in the kit page can have the focus').toBeGreaterThan(0);
      }
    });
  }
}
