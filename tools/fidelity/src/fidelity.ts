import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { Camera } from './capture.ts';
import { type Entries, ratchet } from './ratchet.ts';
import { captureIds, MissingReferences, readReference, root, schemes } from './references.ts';
import { axes, compare } from './score.ts';
import { writeSheet } from './sheet.ts';
import { skips } from './skip.ts';

/**
 * `pnpm fidelity [part of an id ...] [--update] [--base <git ref>]`
 *
 * Draws the controls with the `cupertinoFaithful` definition in WebKit and compares them with real AppKit controls.
 * Fails when a score is lower than in `baseline.json`. `--update` records better scores, and never a lower one.
 * `--base` compares with the file of another commit, so that an edit of the file cannot hide a drop.
 */

const { values: options, positionals: filters } = parseArgs({
  allowPositionals: true,
  options: { update: { type: 'boolean', default: false }, base: { type: 'string' } },
});
const baselineFile = path.join(root, 'tools/fidelity/baseline.json');
const round = (value: number): number => Math.round(value * 100) / 100;

function readBaseline(): Entries {
  if (options.base) {
    const file = path.relative(root, baselineFile);
    return JSON.parse(
      execFileSync('git', ['show', `${options.base}:${file}`], { cwd: root, encoding: 'utf8' }),
    ) as Entries;
  }
  return existsSync(baselineFile) ? (JSON.parse(readFileSync(baselineFile, 'utf8')) as Entries) : {};
}

function components(): Set<string> {
  const { components: list } = JSON.parse(readFileSync(path.join(root, 'packages/ui/slots.json'), 'utf8')) as {
    components: { name: string }[];
  };
  return new Set(list.map(({ name }) => name));
}

/** Every capture is a case, or is skipped for a reason. */
function checkCoverage(ids: readonly string[], cases: readonly string[]): string[] {
  const problems: string[] = [];
  const present = components();
  const scored = new Set(cases);
  for (const id of cases) if (!ids.includes(id)) problems.push(`There is no capture "${id}".`);
  const used = new Set<(typeof skips)[number]>();
  const reasons = new Map<string, number>();
  for (const id of ids) {
    const skip = skips.find(({ match }) => match.test(id));
    if (skip) used.add(skip);
    if (skip && scored.has(id)) problems.push(`"${id}" is a case and is also in src/skip.ts.`);
    if (!skip && !scored.has(id)) problems.push(`"${id}" is neither a case nor in src/skip.ts.`);
    if (skip) reasons.set(skip.reason, (reasons.get(skip.reason) ?? 0) + 1);
  }
  for (const skip of skips) if (!used.has(skip)) problems.push(`src/skip.ts: nothing matches ${String(skip.match)}.`);
  console.log(`\n${cases.length} captures scored in 2 schemes, ${ids.length - cases.length} skipped:`);
  for (const [reason, count] of reasons) console.log(`  ${String(count).padStart(3)}  ${reason}`);
  for (const { waitsFor, match } of skips) {
    if (waitsFor && present.has(waitsFor))
      console.log(`\nTO DO: ui has "${waitsFor}" now. Add cases for ${String(match)}.`);
  }
  return problems;
}

async function run(): Promise<number> {
  const ids = captureIds();
  // Before the browser starts, and with all of them: a half set would look like a good result.
  const baseline = readBaseline();
  for (const key of Object.keys(baseline)) {
    const [scheme, id] = key.split('/') as [(typeof schemes)[number], string];
    readReference(id, scheme);
  }
  const camera = await Camera.open();
  try {
    const selected = camera.cases.filter(
      ({ native }) => filters.length === 0 || filters.some((filter) => native.includes(filter)),
    );
    if (selected.length === 0) throw new Error(`No case contains "${filters.join('" or "')}".`);
    const shots = await camera.shoot(selected);
    const results = shots.map((shot) =>
      Object.assign(shot, {
        result: compare(shot.native, shot.ours, {
          masks: shot.masks,
          text: shot.case.origin !== undefined && !shot.face,
          face: shot.face,
        }),
      }),
    );

    console.log(
      `${'score'.padStart(6)}  ${'was'.padStart(6)}  ${axes.map((axis) => axis.padStart(6)).join(' ')}  case`,
    );
    const now: Entries = {};
    for (const { key, native, result, case: item } of results) {
      const errors = Object.fromEntries(axes.map((axis) => [axis, round(result.errors[axis])])) as typeof result.errors;
      now[key] = { ref: native.hash, score: round(result.score), errors };
      const was = baseline[key]?.score.toFixed(1) ?? 'new';
      const numbers = axes.map((axis) => errors[axis].toFixed(2).padStart(6)).join(' ');
      console.log(
        `${result.score.toFixed(1).padStart(6)}  ${was.padStart(6)}  ${numbers}  ${key}${item.flaw ? ` (${item.flaw})` : ''}`,
      );
    }
    for (const scheme of schemes) {
      const scores = (flawed: boolean): string => {
        const list = results
          .filter((item) => item.scheme === scheme && Boolean(item.case.flaw) === flawed)
          .map((item) => item.result.score);
        if (list.length === 0) return 'none';
        const mean = list.reduce((sum, score) => sum + score, 0) / list.length;
        return `mean ${mean.toFixed(1)}, lowest ${Math.min(...list).toFixed(1)} of ${list.length}`;
      };
      console.log(`${scheme.padEnd(6)} good captures: ${scores(false)}. With a flaw: ${scores(true)}`);
    }

    const partial = filters.length > 0;
    const folder = path.join(root, partial ? 'tools/fidelity/out' : '.shots');
    mkdirSync(folder, { recursive: true });
    const sheetOf = ({ scheme, case: item }: (typeof results)[number]): string => `${item.component}-${scheme}`;
    for (const name of new Set(results.map(sheetOf))) {
      const rows = results.filter((item) => sheetOf(item) === name);
      // oxlint-disable-next-line no-await-in-loop -- One page draws all sheets.
      await writeSheet(camera.page, path.join(folder, `cupertino-fidelity-${name}.png`), rows);
    }
    console.log(`\nContact sheets: ${folder}/cupertino-fidelity-*.png`);

    const problems = partial
      ? []
      : checkCoverage(
          ids,
          camera.cases.map(({ native }) => native),
        );
    const verdict = ratchet(baseline, now, { partial });
    if (verdict.changed.length > 0) {
      console.log(`\nAnother native picture, so no comparison: ${verdict.changed.join(', ')}`);
    }
    if (verdict.drops.length > 0) problems.push(...verdict.drops);
    if (problems.length > 0) {
      console.error(`\nFAILED\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
      return 1;
    }
    if (options.update) {
      const sorted = Object.fromEntries(Object.entries(verdict.next).toSorted(([a], [b]) => a.localeCompare(b, 'en')));
      writeFileSync(baselineFile, `${JSON.stringify(sorted, null, 2)}\n`);
      console.log(`\nok, ${verdict.gains.length} better or new scores recorded in tools/fidelity/baseline.json`);
    } else if (verdict.gains.length > 0) {
      console.log(`\nok, and ${verdict.gains.length} scores are better or new. Record them: pnpm fidelity --update`);
    } else console.log('\nok, no score dropped');
    return 0;
  } finally {
    await camera.close();
  }
}

try {
  process.exitCode = await run();
} catch (error) {
  if (!(error instanceof MissingReferences)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
