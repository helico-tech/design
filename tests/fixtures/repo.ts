import { execFile, execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { designPackages, root } from '@helico-tech/design-build/paths';

export interface CommandResult {
  code: number;
  output: string;
}

/** A copy of the sources of this repo in a temporary folder, to add a design to or to break on purpose. */
export interface RepoCopy {
  dir: string;
  read: (file: string) => string;
  write: (file: string, content: string) => void;
  /** Fails when nothing changes, because a test would then prove nothing. */
  edit: (file: string, change: (content: string) => string) => void;
  remove: (file: string) => void;
  /** Runs a command in the copy, as `pnpm` would. */
  run: (command: string, args: readonly string[], folder?: string) => Promise<CommandResult>;
  delete: () => void;
}

const isSource = (file: string): boolean => !/\/(?:node_modules|dist|test-results)$/.test(file);

export function copyRepo(): RepoCopy {
  // The real path, because Node answers with it: macOS has a link at /var.
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'design-repo-')));
  const packages = ['ui', ...designPackages().map(({ id }) => `design-${id}`)].map((name) => `packages/${name}`);
  const folders = [...packages, 'apps/showcase', 'tools/design-build', 'tools/registry'];
  for (const folder of folders) {
    cpSync(path.join(root, folder), path.join(dir, folder), { recursive: true, filter: isSource });
  }
  for (const file of ['package.json', 'tsconfig.base.json', 'THIRD_PARTY_NOTICES.md']) {
    cpSync(path.join(root, file), path.join(dir, file));
  }
  for (const folder of ['', ...folders]) {
    const modules = path.join(root, folder, 'node_modules');
    if (existsSync(modules)) symlinkSync(modules, path.join(dir, folder, 'node_modules'));
  }
  // The checks ask git for the files. A link is not a folder, so the pattern has no slash at the end.
  writeFileSync(path.join(dir, '.gitignore'), 'node_modules\ndist\n');
  execFileSync('git', ['init', '--quiet'], { cwd: dir });

  const copy: RepoCopy = {
    dir,
    read: (file) => readFileSync(path.join(dir, file), 'utf8'),
    write(file, content) {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), content);
    },
    edit(file, change) {
      const before = copy.read(file);
      const after = change(before);
      if (after === before) throw new Error(`The edit of ${file} changed nothing.`);
      copy.write(file, after);
    },
    remove: (file) => rmSync(path.join(dir, file)),
    run: (command, args, folder = '') =>
      new Promise((resolve) => {
        const bin = path.join(root, 'node_modules/.bin');
        const env = { ...process.env, PATH: `${bin}${path.delimiter}${process.env['PATH']}` };
        execFile(command, args, { cwd: path.join(dir, folder), env }, (error, stdout, stderr) => {
          resolve({ code: error ? Number(error.code ?? 1) : 0, output: stdout + stderr });
        });
      }),
    delete: () => rmSync(dir, { recursive: true, force: true }),
  };
  return copy;
}
