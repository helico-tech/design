import { stateSelectors } from '@helico-tech/design-build/check-designs';
import type { ComponentSpec } from '@helico-tech/design-build/specs';
import { publicTokens, type TokenType } from '@helico-tech/ui/tokens';
import type { RepoCopy } from './repo.ts';

/**
 * Writes the smallest design package that is complete, as somebody would who knows only the contract: the list of public
 * tokens, `slots.json` and the type `DesignOptions`. It is made from them, so a new component needs no change here.
 */

export const thirdDesign = 'pewter';

const black = { colorSpace: 'srgb', components: [0, 0, 0] };
const white = { colorSpace: 'srgb', components: [1, 1, 1] };

/** Colours that something lies on. All others lie on them. */
const isGround = (name: string): boolean =>
  /^color-(?:canvas|surface|raised|sunken|overlay|chrome|sidebar|hover|active|selected|selection-unfocused)$/.test(
    name,
  ) ||
  /-(?:tint|muted|on-fill)$/.test(name) ||
  /^color-on-(?!selection-unfocused)/.test(name);

/** Data needs more than black on white: colours that people can tell apart, and steps from light to dark. */
const lines: Record<string, readonly number[]> = {
  blue: [0.2, 0.4, 0.85],
  orange: [0.8, 0.35, 0],
  teal: [0, 0.55, 0.5],
  yellow: [0.65, 0.5, 0],
  purple: [0.5, 0.25, 0.75],
  pink: [0.85, 0.2, 0.45],
};
/** The colour of a line, a step of a scale or the text on it. `undefined` for all others. */
function dataColor(name: string, scheme: 'dark' | 'light'): object | undefined {
  const srgb = (components: readonly number[]): object => ({ colorSpace: 'srgb', components });
  const [, line = ''] = /^color-(\w+)-line$/.exec(name) ?? [];
  if (lines[line]) return srgb(lines[line]);
  const [, on, scale, step = ''] = /^color-(on-)?(sequential|diverging)-(\d)$/.exec(name) ?? [];
  if (!scale) return undefined;
  const heights = scale === 'sequential' ? [0.92, 0.8, 0.66, 0.52, 0.36, 0.15] : [0.92, 0.78, 0.55, 0.36];
  if (scheme === 'dark') heights.reverse();
  const index = Number(step) - 1;
  const height = heights[scale === 'sequential' ? index : Math.abs(index - 3)]!;
  let tint = [1, 1, 1];
  if (scale === 'diverging' && index !== 3) tint = index < 3 ? [0.6, 0.8, 1] : [1, 0.8, 0.4];
  if (!on) return srgb(tint.map((part) => part * height));
  const [red = 0, green = 0, blue = 0] = tint.map((part) => (part * height) ** 2.2);
  return 0.21 * red + 0.72 * green + 0.07 * blue > 0.18 ? black : white;
}

const px = (value: number): object => ({ value, unit: 'px' });
const values: Record<Exclude<TokenType, 'color'>, unknown> = {
  cubicBezier: [0, 0, 1, 1],
  dimension: px(16),
  duration: { value: 0, unit: 'ms' },
  fontFamily: ['monospace'],
  fontWeight: 400,
  shadow: [{ color: black, offsetX: px(0), offsetY: px(1), blur: px(2), spread: px(0) }],
};

/** The checks find colours in the group `color`. Dots and dashes become the same variable. */
function tokenFile(names: readonly string[], valueOf: (name: string, type: TokenType) => unknown): string {
  const color: Record<string, unknown> = {};
  const others: Record<string, unknown> = {};
  for (const name of names) {
    const type = publicTokens[name as keyof typeof publicTokens];
    const token = { $type: type, $value: valueOf(name, type) };
    if (type === 'color') color[name.slice('color-'.length)] = token;
    else others[name] = token;
  }
  return JSON.stringify({ ui: { color, ...others } });
}

function componentCss({ slots, axes, states, attributes = {}, optional = [], elements = [] }: ComponentSpec): string {
  const [first] = slots;
  const rules = [
    ...slots.map((slot) => `[data-slot='${slot}'] { color: var(--ui-color-text); }`),
    ...Object.entries(axes).flatMap(([axis, all]) =>
      all.map((value) => `[data-slot='${first}'][data-${axis}='${value}'] { gap: var(--ui-space-sm); }`),
    ),
    ...Object.entries(attributes)
      .filter(([attribute]) => !optional.includes(attribute))
      .flatMap(([attribute, all]) =>
        (all.length === 0 ? [''] : all.map((value) => `='${value}'`)).map(
          (value) => `[data-slot='${first}'][data-${attribute}${value}] { gap: var(--ui-space-md); }`,
        ),
      ),
    ...elements.map((element) => `[data-slot='${first}'] ${element} { gap: var(--ui-space-lg); }`),
    ...states.map((state) => {
      const selector = stateSelectors[state][0];
      return `[data-slot='${first}']:is(${selector}, [data-look='${state}']) { color: var(--ui-color-link); }`;
    }),
  ];
  return `@layer components {
  @scope ([data-design='${thirdDesign}']) to (:scope [data-design]) {
    ${rules.join('\n    ')}
  }
}
`;
}

const code = `import { createIcons, defineDesign, type DesignDefinition, type ShellLayout } from '@helico-tech/ui';

const layout: ShellLayout = {
  contentBar: {
    rows: [
      { start: ['sidebarToggle', 'title'], center: ['search'], end: ['actions', 'inspectorToggle', 'account'] },
      { start: ['views'], end: ['viewActions'] },
    ],
    controlSize: 'md',
    toolbarDisplay: 'label',
  },
  omit: ['brand', 'breadcrumbs', 'history'],
};

export const ${thirdDesign}: DesignDefinition = defineDesign({
  id: '${thirdDesign}',
  name: 'Pewter',
  icons: createIcons({ strokeWidth: 1 }),
  options: {
    density: 'regular',
    select: { overlapTrigger: false },
    dialog: { presentation: 'center', closeButton: true },
    tooltip: { delay: 0, offset: 4 },
    formSection: { fieldOrientation: 'vertical' },
    appShell: {
      regular: layout,
      narrow: layout,
      closed: null,
      breadcrumbs: 'full',
      collapsedSidebar: 'hidden',
      sidebarRange: [200, 300],
      inspectorRange: [200, 300],
    },
  },
});
`;

export function writeThirdDesign(repo: RepoCopy, specs: readonly ComponentSpec[]): void {
  const folder = `packages/design-${thirdDesign}`;
  const colors = Object.keys(publicTokens).filter((name) => name.startsWith('color-'));
  const others = Object.keys(publicTokens).filter((name) => !colors.includes(name));
  const files = (name: string): object[] => [{ $ref: `${name}.tokens.json` }];

  repo.write(`${folder}/package.json`, JSON.stringify({ name: `@helico-tech/design-${thirdDesign}`, type: 'module' }));
  repo.write(
    `${folder}/tokens/${thirdDesign}.resolver.json`,
    JSON.stringify({
      version: '2025.10',
      resolutionOrder: [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/scheme' }],
      sets: { base: { sources: files('base') } },
      modifiers: { scheme: { default: 'light', contexts: { light: files('light'), dark: files('dark') } } },
    }),
  );
  repo.write(
    `${folder}/tokens/base.tokens.json`,
    tokenFile(others, (_, type) => values[type as Exclude<TokenType, 'color'>]),
  );
  repo.write(
    `${folder}/tokens/light.tokens.json`,
    tokenFile(colors, (name) => dataColor(name, 'light') ?? (isGround(name) ? white : black)),
  );
  repo.write(
    `${folder}/tokens/dark.tokens.json`,
    tokenFile(colors, (name) => dataColor(name, 'dark') ?? (isGround(name) ? black : white)),
  );

  const styled = specs.filter(({ structural }) => structural !== true);
  for (const spec of styled) repo.write(`${folder}/src/${spec.name}.css`, componentCss(spec));
  const sheets = ['tokens.gen', ...styled.map(({ name }) => name)];
  repo.write(`${folder}/src/styles.css`, sheets.map((name) => `@import './${name}.css';\n`).join(''));
  repo.write(`${folder}/src/index.ts`, code);
}
