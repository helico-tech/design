import { afterEach, beforeEach, expect, test } from 'vitest';
import { fence } from '../../tools/design-build/src/fence';

/**
 * `fence` writes the `@scope` of a design as selectors, because that is faster. Here the browser's own `@scope` says what
 * the answer has to be: every rule gives one custom property, and each element must end with the same values both ways.
 */

// Designs next to each other, in each other, and the same one again with other settings or as a popup.
const page = `
  <div data-slot="button">outside</div>
  <section data-design="x" data-slot="root">
    <button data-slot="button"><i data-slot="icon"></i></button>
    <div data-design="y" data-slot="root" data-narrow>
      <button data-slot="button" data-size="md"><i data-slot="icon"></i></button>
      <div data-design="x" data-slot="root" data-narrow>
        <button data-slot="button" data-size="md"><i data-slot="icon"></i></button>
        <p data-slot="text"><i data-slot="icon"></i><button data-slot="button"></button></p>
      </div>
    </div>
    <div><button data-slot="button"></button></div>
    <div data-design="x" data-narrow>
      <button data-slot="button" data-size="md"><i data-slot="icon"></i></button>
      <div data-design="x" data-slot="root">
        <button data-slot="button"><i data-slot="icon"></i></button>
        <p data-slot="text"><i data-slot="icon"></i></p>
      </div>
    </div>
  </section>
  ${['x', 'y', 'x', 'y', 'x'].reduceRight(
    (inside, id) => `
      <section data-design="${id}" data-slot="root" data-narrow>
        <button data-slot="button" data-size="md"><i data-slot="icon"></i></button>
        <div data-slot="text"><i data-slot="icon"></i><button data-slot="button"></button></div>
        ${inside}
      </section>`,
    '',
  )}
  <section data-design="x">
    <div data-slot="text">
      <button data-slot="button"><i data-slot="icon"></i></button>
      <div data-design="x" data-slot="button">
        <i data-slot="icon"></i>
        <button data-slot="button"><i data-slot="icon"></i></button>
        <p data-slot="text"><i data-slot="icon"></i></p>
      </div>
      <div data-design="y"><button data-slot="button"><i data-slot="icon"></i></button></div>
    </div>
  </section>
  <section data-design="y" data-slot="root">
    <button data-slot="button"><i data-slot="icon"></i></button>
    <div data-design="x" data-slot="root"><button data-slot="button" data-size="md"><i data-slot="icon"></i></button></div>
  </section>`;

const selectors = [
  `[data-slot='button']`,
  `[data-slot='button'], [data-slot='text'] > [data-slot='icon']`,
  `[data-slot='text'] [data-slot='icon']`,
  `[data-slot='text'] [data-slot='button'] > [data-slot='icon']`,
  `[data-slot='text']\n      [data-slot='button']\n      > [data-slot='icon']`,
  `:not([data-slot='text']) > [data-slot='button']`,
  `:not([data-slot='button']) > [data-slot='icon']`,
  `:scope [data-slot='text'] [data-slot='icon']`,
  `:scope[data-narrow] [data-slot='text'] [data-slot='button']`,
  `:scope[data-narrow] > [data-slot='text'] [data-slot='icon']`,
  `:scope > [data-slot='text'] > [data-slot='button'] [data-slot='icon']`,
  `& > [data-slot='button']`,
  `:scope`,
  `:scope[data-narrow]`,
  `:scope[data-narrow] [data-slot='button']`,
  `:scope[data-narrow] > [data-slot='button'][data-size]`,
  `:scope:not([data-narrow]) [data-slot='icon']`,
  `:is([data-size='md'], [data-size='lg']) > [data-slot='icon']`,
  `[data-slot='button']:has(> [data-slot='icon'])`,
  `[data-slot='icon'] + [data-slot='button']`,
  `[data-slot='icon'] ~ [data-slot='button']`,
  `[data-slot='text'] > * + *`,
  `[data-slot='text'] > * + [data-slot='button']`,
  `i + button`,
  `:is([data-slot='icon'], [data-slot='text']) + [data-slot='button']`,
  `:not([data-slot='button']) + [data-slot='button']`,
  `i, [data-slot='button']`,
  `[data-slot='icon']:not(:last-child, [data-slot='text'] > *) + [data-slot='button']`,
  `[data-slot='icon']:is([data-size], :empty) ~ [data-slot='button']`,
  `[data-slot='icon'] { &:not(:has(> i)) + [data-slot='button']`,
  `[data-slot='icon'] { & + [data-slot='button']`,
  `i { & + [data-slot='button']`,
  `[data-slot='text'] { > * + *`,
  `[data-slot='text'] { > i { & + *`,
  `@media (min-width: 1px) { i`,
  `:is(:scope[data-narrow], :scope[data-other]) [data-slot='icon']`,
  `[data-slot='button'] { [data-slot='icon']`,
  `[data-slot='button'] { &[data-size='md']`,
  `[data-slot='button'] { > [data-slot='icon']`,
  `[data-slot='icon'] { :scope[data-narrow] &`,
  `[data-slot='icon'] { [data-slot='button'] > &`,
  `[data-slot='icon'] { [data-slot='text'] &`,
  `[data-slot='text'] { [data-slot='icon']`,
  `[data-slot='text'] { > [data-slot='button'] [data-slot='icon']`,
  `[data-slot='text'] { [data-slot='button'], &:not([data-size]) > [data-slot='icon']`,
  `[data-slot='button'] { @media (min-width: 1px) { &:not([data-size])`,
  `@media (min-width: 1px) { [data-slot='button'] { [data-slot='icon']`,
];
const pseudoElements = [
  `[data-slot='button']::before`,
  `[data-slot='button']:before`,
  `[data-slot='button'] { &::before`,
  `[data-slot='button'] { [data-slot='icon']::after`,
  `:scope[data-narrow] [data-slot='button']::after`,
];

const block = (id: string, body: string): string =>
  `@layer components { @scope ([data-design='${id}']) to (:scope [data-design]) { ${body} } }`;
const closed = (selector: string, declarations: string): string =>
  `${selector} { ${declarations} }${' }'.repeat(selector.split('{').length - 1)}`;

const style = document.createElement('style');
const root = document.createElement('div');
beforeEach(() => {
  root.innerHTML = page;
  document.head.append(style);
  document.body.append(root);
});
afterEach(() => {
  style.remove();
  root.remove();
});

function valuesOf(css: string, name: string): string[] {
  style.textContent = css;
  return [...root.querySelectorAll('*')].flatMap((element) =>
    [null, '::before', '::after'].map((pseudo) => getComputedStyle(element, pseudo).getPropertyValue(name)),
  );
}

function expectSame(css: string, name: string): void {
  const written = valuesOf(css, name);
  expect(new Set(written).size, 'the rule is about some elements and not about others').toBeGreaterThan(1);
  const fenced = fence(css);
  expect(fenced).not.toContain('scope');
  expect(valuesOf(fenced, name)).toEqual(written);
}

test.each([...selectors, ...pseudoElements])('is about the same elements: %s', (selector) => {
  // `outline-offset` is not inherited, so it shows which element has the rule itself.
  const content = pseudoElements.includes(selector) ? `content: '';` : '';
  expectSame(block('x', closed(selector, `${content} outline-offset: 7px`)), 'outline-offset');
});

test('a rule wins from the same rules as before', () => {
  const body = [...selectors, ...selectors.toReversed()]
    .map((selector, index) => closed(selector, `outline-offset: ${index + 1}px`))
    .join('\n');
  expectSame(`${block('x', body)}\n${block('y', body.replaceAll(/(\d+)px }/g, '1$1px }'))}`, 'outline-offset');
});

// Chromium looks at the whole table again for each row that comes, when anything could stand before a `+` or `~`.
test.each([
  `[data-slot='text'] + [data-slot='button']`,
  `[data-slot='text'] { & ~ [data-slot='button']`,
  `[data-slot='text']:not(:empty) + [data-slot='button']`,
  `[data-slot='text'] > * + *`,
])('says what stands before the next element: %s', (selector) => {
  const fenced = fence(block('x', closed(selector, 'outline-offset: 7px')));
  expect(fenced).not.toMatch(/:where\(:not\([^+~]*[+~]/);
  expect(fenced).not.toMatch(/\*(?::where\([^+~]*\))? \+/);
});

test('keeps an animation that is written inside the block', () => {
  const css = fence(block('x', `[data-slot='button'] { animation: slide 1s } @keyframes slide { to { opacity: 0 } }`));
  style.textContent = css;
  const { sheet } = style;
  const [layer] = [...sheet!.cssRules] as CSSLayerBlockRule[];
  expect([...layer!.cssRules].map((rule) => rule.constructor.name)).toEqual(['CSSStyleRule', 'CSSKeyframesRule']);
});

test.each([
  [`[data-slot='button'] :scope`, 'only the first part'],
  [`[data-slot='button']:not(:scope[data-narrow] *)`, 'only the first part'],
  [`[data-slot='button'] > &`, 'can only stand in front'],
  [`[data-slot='button'] { :scope[data-narrow] [data-slot='icon']`, 'needs a "&"'],
])('refuses %s', (selector, message) => {
  expect(() => fence(block('x', closed(selector, 'outline-offset: 7px')))).toThrow(message);
});
