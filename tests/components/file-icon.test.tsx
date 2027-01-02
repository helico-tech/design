import { FileIcon } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

describe.each(designs)('FileIcon in $id', (design) => {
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
    for (const name of ['Picture', 'Sound', 'Folder', 'Unknown file']) {
      await expect.element(screen.getByRole('img', { name })).toBeVisible();
    }
    await expect.element(screen.getByRole('img', { name: 'Text' })).not.toBeInTheDocument();
  });
});
