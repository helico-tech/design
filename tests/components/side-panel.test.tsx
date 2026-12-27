import { SidePanel, type SidePanelProps } from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderIn } from '../support/render';

function Page(props: Partial<SidePanelProps>): React.ReactElement {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Meridiaan
      </button>
      <div style={{ height: 300 }}>
        <SidePanel open={open} onClose={() => setOpen(false)} title="Details" {...props}>
          <button type="button">Captain</button>
        </SidePanel>
      </div>
    </>
  );
}

describe.each(designs)('SidePanel in $id', (design) => {
  test('stands beside the page, and gives the focus back when people close it', async () => {
    const ref = vi.fn();
    const screen = await renderIn(design, <Page ref={ref} />);
    const opener = screen.getByRole('button', { name: 'Meridiaan' });
    await opener.click();
    const panel = screen.getByRole('complementary', { name: 'Details' });
    await expect.element(panel).toBeVisible();
    expect(ref).toHaveBeenCalledWith(panel.element());
    expect(document.activeElement).toBe(opener.element());
    await screen.getByRole('button', { name: 'Captain' }).click();
    await userEvent.keyboard('{Escape}');
    await expect.element(panel).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement).toBe(opener.element());
  });

  test('is a drawer on a phone', async () => {
    await page.viewport(390, 700);
    try {
      const screen = await renderIn(design, <Page />);
      await screen.getByRole('button', { name: 'Meridiaan' }).click();
      await expect.element(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();
    } finally {
      await page.viewport(1280, 720);
    }
  });
});
