import { FileIcon } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('FileIcon in $id', (design) => {
  test('keeps the outline and inner mark from thickening when the icon grows', async () => {
    await renderIn(design, <FileIcon name="harbour.png" size="xl" />);
    const paths = document.querySelectorAll('[data-slot="file-icon"] path');
    expect(paths).toHaveLength(2);
    expect([...paths].map((path) => getComputedStyle(path).vectorEffect)).toEqual([
      'non-scaling-stroke',
      'non-scaling-stroke',
    ]);
  });

  test('names the kind of file and honors an explicit kind', async () => {
    const screen = await renderIn(
      design,
      <>
        <FileIcon name="Harbour.JPG" />
        <FileIcon type="audio/ogg" name="untyped" />
        <FileIcon kind="folder" name="reports.zip" />
        <FileIcon name="file.constructor" />
        <FileIcon name="hidden.txt" decorative />
      </>,
    );
    await Promise.all(
      ['Picture', 'Sound', 'Folder', 'Unknown file'].map((name) =>
        expect.element(screen.getByRole('img', { name })).toBeVisible(),
      ),
    );
    await expect.element(screen.getByRole('img', { name: 'Text' })).not.toBeInTheDocument();
  });
});
