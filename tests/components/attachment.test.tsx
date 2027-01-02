import { Attachment, Button } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, slot } from '../support/render';

describe.each(designs)('Attachment in $id', (design) => {
  test('keeps the extension and announces progress in steps', async () => {
    const screen = await renderAgainIn(
      design,
      <Attachment name="ferry photograph.png" status="uploading" progress={24} />,
    );
    expect(slot('attachment-name').textContent).toBe('ferry photograph.png');
    expect(slot('attachment-end').textContent).toBe('otograph.png');
    const before = slot('attachment-announcement').textContent;
    expect(before).toBe('Uploading · 20%');
    await screen.rerender(<Attachment name="ferry photograph.png" status="uploading" progress={25} />);
    expect(slot('attachment-announcement').textContent).toBe(before);
  });

  test('cuts a long name in the middle, so that its end stays in sight', async () => {
    await renderIn(
      design,
      <div style={{ width: 200 }}>
        <Attachment name="Inspection of the mooring winch 0001.svg" />
      </div>,
    );
    const [start, end] = [slot('attachment-start'), slot('attachment-end')];
    expect(end.textContent).toBe('0001.svg');
    expect(start.scrollWidth).toBeGreaterThan(start.clientWidth);
    expect(end.scrollWidth).toBeLessThanOrEqual(end.clientWidth);
    expect(slot('attachment').getBoundingClientRect().right).toBeGreaterThanOrEqual(end.getBoundingClientRect().right);
  });

  test('keeps keyboard focus when retry disappears or the file is removed', async () => {
    function Demo(): React.ReactElement {
      const [status, set] = React.useState<'failed' | 'waiting' | 'removed'>('failed');
      return (
        <>
          {status !== 'removed' && (
            <Attachment
              name="ferry.png"
              status={status}
              onRetry={() => set('waiting')}
              onRemove={() => set('removed')}
            />
          )}
          <Button>Next</Button>
        </>
      );
    }
    const screen = await renderIn(design, <Demo />);
    await pressTab();
    await expect.element(screen.getByRole('button', { name: 'Retry ferry.png' })).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect.element(screen.getByRole('button', { name: 'Remove ferry.png' })).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect.element(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });
});
