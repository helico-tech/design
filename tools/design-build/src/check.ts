import { checkDesign } from './check-designs.ts';
import { checkForbidden, checkPages, checkUi } from './check-source.ts';
import { checkContrast } from './contrast.ts';
import { designPackages } from './paths.ts';
import { loadSpecs } from './specs.ts';

/**
 * `pnpm check [design ...]`: the rules that keep one component library usable with every design. With names it checks
 * only those designs, for the work on one of them.
 */

const all = designPackages();
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !all.some((design) => design.id === id));
if (unknown.length > 0) {
  console.error(`There is no packages/design-${unknown[0]}. Known: ${all.map(({ id }) => id).join(', ')}`);
  process.exit(1);
}
const designs = wanted.length > 0 ? all.filter(({ id }) => wanted.includes(id)) : all;

let failed = 0;
function report(name: string, problems: readonly string[], success: string): void {
  if (problems.length === 0) {
    console.log(`ok      ${name}: ${success}`);
    return;
  }
  failed += problems.length;
  console.error(`FAILED  ${name}: ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}`);
  for (const problem of problems) console.error(`    ${problem}`);
}

const specs = await loadSpecs();
const slotCount = specs.reduce((sum, spec) => sum + spec.slots.length, 0);
const designIds = all.map(({ id }) => id);

if (wanted.length === 0) {
  report('ui', checkUi(designIds, specs), 'no looks, no design names, every slot has a contract');
  report('pages', checkPages(designIds, specs), 'no CSS, no style, no design names, every component has a kit page');
  report('forbidden', checkForbidden(), 'no foreign names, fonts or pictures');
}
for (const design of designs) {
  report(
    `design-${design.id}`,
    checkDesign(design, specs),
    `styles all ${slotCount} slots of ${specs.length} components, with every variant and state`,
  );
  try {
    // oxlint-disable-next-line no-await-in-loop -- The output keeps the order of the designs.
    const { problems, checked } = await checkContrast(design);
    report(`contrast ${design.id}`, problems, `${checked} pairs`);
  } catch (error) {
    report(`contrast ${design.id}`, [error instanceof Error ? error.message : String(error)], '');
  }
}
if (failed > 0) process.exitCode = 1;
