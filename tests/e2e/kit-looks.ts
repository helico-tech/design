import type { Frame, Page } from '@playwright/test';

/**
 * Looks at the kit as people do: with eyes, not with the source. For every variant and state of a component it takes one
 * element that has it, removes it, and says whether anything on the screen would change.
 */

export interface Toggle {
  /** `size lg`, `state hover`, `focus of select-trigger`. */
  label: string;
  /** Elements that have it. The first one with a difference is enough. */
  selector: string;
  attribute: string;
  /** What the element gets instead. `null` removes the attribute. */
  instead: string | null;
}

/** Runs in the page. Returns the labels of the toggles that change something that people can see. */
export function visibleToggles(frame: Frame, toggles: readonly Toggle[]): Promise<string[]> {
  return frame.evaluate((entries) => {
    const looksOf = (element: Element): string => {
      const parts: string[] = [];
      for (const one of [element, ...element.querySelectorAll('*')]) {
        const box = one.getBoundingClientRect();
        parts.push(`${box.x} ${box.y} ${box.width} ${box.height}`);
        for (const pseudo of [undefined, '::before', '::after', '::placeholder']) {
          const style = getComputedStyle(one, pseudo);
          if ((pseudo === '::before' || pseudo === '::after') && style.content === 'none') continue;
          for (const name of style) {
            // Variables are only seen through what uses them, and a pointer that changes is no look of the element.
            if (name.startsWith('--') || name === 'cursor') continue;
            parts.push(style.getPropertyValue(name));
          }
        }
      }
      return parts.join('|');
    };
    const seen: string[] = [];
    for (const { label, selector, attribute, instead } of entries) {
      // The smallest first, because one can be the whole page, and to look at all of that takes seconds.
      const found = [...document.querySelectorAll(selector)].slice(0, 12);
      // Something around it can change as well, for example the frame of an input.
      const rootOf = (element: Element): Element =>
        element.closest('[data-cell], [data-slot="portal-root"], .kit-specimen, .scene') ?? element;
      const partsIn = (element: Element): number => element.querySelectorAll('*').length;
      const sizes = new Map(found.map((element) => [element, partsIn(rootOf(element)) + partsIn(element) / 10_000]));
      for (const element of found.toSorted((a, b) => (sizes.get(a) ?? 0) - (sizes.get(b) ?? 0))) {
        const value = element.getAttribute(attribute);
        if (value === null) continue;
        const root = rootOf(element);
        // A pointer is on an element and on what is around it at once, so a forced look goes from both at once.
        const sameLook = attribute === 'data-look' ? root.querySelectorAll(`[data-look="${value}"]`) : [];
        // A component can say its variant again on elements without a slot right in it, and changes all of them at once.
        const again = [...element.children].filter(
          (one) => !one.hasAttribute('data-slot') && one.getAttribute(attribute) === value,
        );
        const changed = new Set([element, ...sameLook, ...again]);
        const before = looksOf(root);
        for (const one of changed) {
          if (instead === null) one.removeAttribute(attribute);
          else one.setAttribute(attribute, instead);
        }
        const after = looksOf(root);
        for (const one of changed) one.setAttribute(attribute, value);
        if (before !== after) {
          seen.push(label);
          break;
        }
      }
    }
    return seen;
  }, toggles);
}

/**
 * Everything that is on, open or chosen and looks the same when it is not. By pictures, because with the colours of the
 * system the browser reports other colours than it paints: it says "a hint of grey on white", and paints white.
 */
export async function chosenLooksTheSame(page: Page, frame: Frame): Promise<string[]> {
  const same: string[] = [];
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  for (const attribute of ['data-checked', 'data-highlighted', 'data-pressed', 'data-selected']) {
    // At rest: a ring of the focus can differ while the chosen row itself does not. Without the last step of a path, which
    // is the only one that is no link, without buttons that have their menu open, and the mark in a row belongs to the row.
    const others =
      '[data-look], [data-disabled], [data-popup-open], [data-slot^="breadcrumbs"], [data-slot$="indicator"]';
    const selector = `[data-slot][${attribute}]:not(${others})`;
    // oxlint-disable no-await-in-loop -- There is one page to take pictures of.
    for (const element of await frame.$$(selector)) {
      if (frame.parentFrame()) await (await frame.frameElement()).scrollIntoViewIfNeeded();
      if (!(await element.isVisible())) continue;
      await element.scrollIntoViewIfNeeded();
      const box = await element.boundingBox();
      const value = await element.getAttribute(attribute);
      if (!box || value === null) continue;
      // With what stands around it, such as a ring. Nothing is outside the window.
      const x = Math.max(0, box.x - 4);
      const y = Math.max(0, box.y - 4);
      const width = Math.min(view.width, box.x + box.width + 4) - x;
      const height = Math.min(view.height, box.y + box.height + 4) - y;
      if (width < 8 || height < 8) continue;
      const picture = (): Promise<Buffer> => page.screenshot({ animations: 'disabled', clip: { x, y, width, height } });
      const before = await picture();
      await element.evaluate((one, name) => one.removeAttribute(name), attribute);
      const after = await picture();
      await element.evaluate((one, [name = '', old = '']) => one.setAttribute(name, old), [attribute, value]);
      if (before.equals(after)) {
        const slot = await element.getAttribute('data-slot');
        const text = await element.textContent();
        same.push(`${slot ?? ''} ${attribute}: ${text ?? ''}`);
      }
    }
    // oxlint-enable no-await-in-loop
  }
  return same;
}

/** How each of these states is written in the page. */
const marks = {
  invalid: '[data-invalid]',
  disabled: '[data-disabled]',
  hover: '[data-look="hover"]',
  active: '[data-look="active"]',
};

/**
 * Takes a state away from everything in a cell of the kit, and says of which parts the pixels change, as `slot state`. One
 * difference somewhere in a component is not enough: grey words would hide that the switch beside them still looks as if
 * it works.
 */
export async function partsThatChange(
  page: Page,
  frame: Frame,
  slots: readonly string[],
  states: readonly (keyof typeof marks)[],
): Promise<{ changed: string[]; same: string[] }> {
  const changed = new Set<string>();
  const same = new Set<string>();
  const view = page.viewportSize() ?? { width: 0, height: 0 };
  // oxlint-disable no-await-in-loop -- There is one page to take pictures of.
  if (frame.parentFrame()) await (await frame.frameElement()).scrollIntoViewIfNeeded();
  await frame.evaluate(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      [data-one-part] :not([data-alone]) { visibility: hidden !important }
      [data-one-part] [data-alone] { visibility: visible !important }
    `);
    document.adoptedStyleSheets.push(sheet);
  });
  for (const state of states) {
    for (const slot of slots) {
      const part = `${slot} ${state}`;
      for (const element of (await frame.$$(`[data-slot="${slot}"]${marks[state]}`)).slice(0, 24)) {
        // What is chosen may stay as it is under the pointer. What is off or wrong must show it everywhere.
        if ((state === 'hover' || state === 'active' ? changed : same).has(part)) break;
        // Something that only holds the parts has nothing to show itself.
        const paints = await element.evaluate((one) => {
          // Nobody sees it, or something else has the word: the spinner of a button that is busy, the ring of the focus.
          const { opacity, clipPath } = getComputedStyle(one);
          if (opacity === '0' || clipPath !== 'none') return false;
          if (one.closest('[data-visually-hidden], [data-loading], [data-look="focus"]')) return false;
          // The message about a mistake is only there when there is one.
          if (one.matches('[data-slot$="-error"]')) return false;
          const clear = 'rgba(0, 0, 0, 0)';
          const hasGround = (pseudo?: string): boolean => {
            const style = getComputedStyle(one, pseudo);
            if (pseudo && style.content === 'none') return false;
            return (
              style.backgroundColor !== clear ||
              style.backgroundImage !== 'none' ||
              style.boxShadow !== 'none' ||
              (style.borderTopWidth !== '0px' && style.borderTopColor !== clear)
            );
          };
          const hasWords = [...one.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim());
          return (
            hasWords ||
            one.matches('svg, input, textarea, :has(> svg), :has(> [data-slot="icon"])') ||
            hasGround() ||
            hasGround('::before') ||
            hasGround('::after')
          );
        });
        if (!paints || !(await element.isVisible())) continue;
        await element.scrollIntoViewIfNeeded();
        const box = await element.boundingBox();
        if (!box) continue;
        const x = Math.max(0, box.x - 4);
        const y = Math.max(0, box.y - 4);
        const width = Math.min(view.width, box.x + box.width + 4) - x;
        const height = Math.min(view.height, box.y + box.height + 4) - y;
        if (width < 6 || height < 6) continue;
        const picture = (): Promise<Buffer> =>
          page.screenshot({ animations: 'disabled', clip: { x, y, width, height } });
        // Without the parts in it that have the state too, or the thumb that turns grey would speak for its track.
        await element.evaluate(
          (one, others) => {
            for (const each of [one, ...one.querySelectorAll('*')]) {
              const nearest = each.closest(others);
              if (nearest === one || each === one) each.setAttribute('data-alone', '');
            }
            document.documentElement.setAttribute('data-one-part', '');
          },
          slots.map((name) => `[data-slot="${name}"]${marks[state]}`).join(', '),
        );
        const before = await picture();
        const undo = await element.evaluateHandle((one, name) => {
          const root = one.closest('[data-cell], [data-slot="portal-root"], .kit-specimen, .scene') ?? one;
          const removed: [Element, string, string][] = [];
          for (const each of [root, ...root.querySelectorAll('*')]) {
            for (const attribute of name === 'disabled'
              ? ['data-disabled', 'disabled']
              : [`data-${name}`, 'data-look']) {
              const value = each.getAttribute(attribute);
              if (value === null || (attribute === 'data-look' && value !== name)) continue;
              removed.push([each, attribute, value]);
              each.removeAttribute(attribute);
            }
          }
          return (): void => {
            for (const [each, attribute, value] of removed) each.setAttribute(attribute, value);
            for (const each of document.querySelectorAll('[data-alone]')) each.removeAttribute('data-alone');
            document.documentElement.removeAttribute('data-one-part');
          };
        }, state);
        const after = await picture();
        await undo.evaluate((run) => run());
        (before.equals(after) ? same : changed).add(part);
      }
    }
  }
  // oxlint-enable no-await-in-loop
  return { changed: [...changed], same: [...same] };
}

/** Focuses everything that the keyboard can reach, by slot. Returns the slots whose focus nobody can see. */
export function invisibleFocus(
  frame: Frame,
  slots: readonly string[],
): Promise<{ checked: string[]; hidden: string[] }> {
  return frame.evaluate((own) => {
    const ringOf = (element: Element): string => {
      const parts: string[] = [];
      for (let one: Element | null = element; one && !one.matches('.kit-panel-body, body'); one = one.parentElement) {
        for (const pseudo of [undefined, '::before', '::after']) {
          const style = getComputedStyle(one, pseudo);
          const outline = style.outlineStyle === 'none' ? '' : `${style.outlineWidth} ${style.outlineColor}`;
          parts.push(outline, style.boxShadow, style.borderColor, style.backgroundColor, style.clipPath);
        }
      }
      return parts.join('|');
    };
    const checked = new Set<string>();
    const hidden = new Set<string>();
    const start = document.activeElement;
    for (const slot of own) {
      // The handle of a slider has an input of Base UI in it, without a slot, and that gets the focus.
      // The frame of a field is no control itself: the input in it gets the focus, and the frame shows it.
      // The part of a list that people drag or press can be a button of another component.
      const inside = ':is(button, input[type="range"], input[data-slot], textarea[data-slot])';
      const selector = `[data-slot="${slot}"], [data-slot="${slot}"] > ${inside}`;
      const candidates = [...document.querySelectorAll<HTMLElement>(selector)].filter(
        (element) =>
          element.tabIndex >= 0 &&
          // In a list the row with the focus is `data-highlighted`, a state with a look of its own.
          !element.matches('[role="option"], [role^="menuitem"]') &&
          !element.closest('[data-look], [data-disabled], [disabled], [inert], [aria-hidden="true"]') &&
          element.getBoundingClientRect().width > 0,
      );
      for (const element of candidates.slice(0, 3)) {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        const before = ringOf(element);
        // As from the keyboard, or `:focus-visible` would not count.
        element.focus({ preventScroll: true, focusVisible: true });
        if (document.activeElement !== element) continue;
        checked.add(slot);
        if (ringOf(element) === before) hidden.add(slot);
      }
    }
    if (start instanceof HTMLElement) start.focus({ preventScroll: true });
    return { checked: [...checked], hidden: [...hidden] };
  }, slots);
}
