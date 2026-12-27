import { readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { type ComponentSpec, componentStates } from '../../../packages/ui/src/core/component-spec.ts';
import { uiDir } from './paths.ts';

export type { ComponentSpec, ComponentState } from '../../../packages/ui/src/core/component-spec.ts';

const srcDir = path.join(uiDir, 'src');
const kebab = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export class SpecError extends Error {
  constructor(problems: readonly string[]) {
    super(`The styling contract of ui is not right.\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);
    this.name = 'SpecError';
  }
}

function isStringList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

/** `*.spec.ts` files cannot say `satisfies ComponentSpec`, so the shape is checked here. */
function checkSpec(file: string, spec: Partial<ComponentSpec>): string[] {
  const problems: string[] = [];
  const report = (problem: string): void => void problems.push(`${file}: ${problem}`);
  const {
    name,
    slots,
    axes,
    states,
    attributes = {},
    optional = [],
    structural,
    everywhere = [],
    elements = [],
    ...unknown
  } = spec;
  if (typeof name !== 'string' || !kebab.test(name)) report(`"name" must be kebab-case`);
  else if (`${name}.spec.ts` !== path.basename(file))
    report(`"name" is "${name}", so the file must be ${name}.spec.ts`);
  if (!isStringList(slots) || slots.length === 0) report('"slots" must be a list with at least one slot');
  else {
    for (const slot of slots) if (!kebab.test(slot)) report(`slot "${slot}" must be kebab-case`);
    if (new Set(slots).size !== slots.length) report('a slot is listed twice');
  }
  if (typeof axes !== 'object' || axes === null) report('"axes" must be an object');
  else {
    for (const [axis, values] of Object.entries(axes)) {
      if (!kebab.test(axis)) report(`axis "${axis}" must be kebab-case`);
      if (!isStringList(values) || values.length < 2) report(`axis "${axis}" needs at least two values`);
      else if (new Set(values).size !== values.length) report(`axis "${axis}" lists a value twice`);
    }
  }
  if (!isStringList(states)) report('"states" must be a list');
  else {
    for (const state of states) {
      if (!(componentStates as readonly string[]).includes(state)) report(`unknown state "${state}"`);
    }
  }
  for (const [attribute, values] of Object.entries(attributes)) {
    if (!kebab.test(attribute)) report(`attribute "${attribute}" must be kebab-case`);
    if (!isStringList(values)) report(`attribute "${attribute}" needs a list of values, [] when it has none`);
    if (axes && attribute in axes) report(`attribute "${attribute}" is an axis too`);
    if ((states as readonly string[] | undefined)?.includes(attribute))
      report(`attribute "${attribute}" is a state too`);
  }
  if (!isStringList(optional)) report('"optional" must be a list');
  else
    for (const attribute of optional)
      if (!(attribute in attributes)) report(`"optional" names "${attribute}", which is not in "attributes"`);
  if (structural !== undefined && structural !== true) {
    if (!isStringList(structural)) report('"structural" is true or a list of slots');
    else
      for (const slot of structural)
        if (!slots?.includes(slot)) report(`"structural" names "${slot}", which is not a slot`);
  }
  if (!isStringList(everywhere)) report('"everywhere" must be a list');
  else
    for (const axis of everywhere)
      if (!axes || !(axis in axes)) report(`"everywhere" names "${axis}", which is not an axis`);
  if (!isStringList(elements) || elements.some((element) => !/^[a-z][a-z0-9]*$/.test(element)))
    report('"elements" must be a list of names of HTML elements');
  for (const key of Object.keys(unknown)) report(`unknown key "${key}"`);
  return problems;
}

/** Every `*.spec.ts` in `ui`, sorted by name. Throws a `SpecError` that lists every mistake. */
export async function loadSpecs(): Promise<ComponentSpec[]> {
  const files = readdirSync(srcDir, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.spec.ts'));
  const problems: string[] = [];
  const specs: ComponentSpec[] = [];
  const modules = await Promise.all(
    files.map(async (file) => [file, (await import(pathToFileURL(path.join(srcDir, file)).href)) as object] as const),
  );
  for (const [file, module] of modules) {
    const exported = Object.values(module) as Partial<ComponentSpec>[];
    const [spec] = exported;
    if (!spec || exported.length !== 1) {
      problems.push(`${file}: must export exactly one spec`);
      continue;
    }
    const mistakes = checkSpec(file, spec);
    problems.push(...mistakes);
    if (mistakes.length === 0) specs.push(spec as ComponentSpec);
  }
  const owners = new Map<string, string>();
  for (const spec of specs) {
    for (const slot of spec.slots) {
      const owner = owners.get(slot);
      if (owner) problems.push(`slot "${slot}" belongs to both "${owner}" and "${spec.name}"`);
      owners.set(slot, spec.name);
    }
  }
  if (problems.length > 0) throw new SpecError(problems);
  return specs.toSorted((a, b) => a.name.localeCompare(b.name, 'en'));
}

/** The published contract file. Same content on every machine, so `pnpm gen --check` can compare text. */
export function slotsJson(specs: readonly ComponentSpec[]): string {
  const components = specs.map(
    ({ name, structural, slots, axes, states, attributes, optional, everywhere, elements }) => ({
      name,
      ...(structural ? { structural } : {}),
      slots,
      axes,
      states,
      ...(attributes ? { attributes } : {}),
      ...(optional ? { optional } : {}),
      ...(everywhere ? { everywhere } : {}),
      ...(elements ? { elements } : {}),
    }),
  );
  return `${JSON.stringify({ generatedBy: 'pnpm gen, from packages/ui/src/**/*.spec.ts', components }, null, 2)}\n`;
}
