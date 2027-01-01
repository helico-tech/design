import { Button, DesignProvider, IconButton, SidePanel, type SidePanelProps } from '@helico-tech/ui';
import { SplitView } from '@helico-tech/ui/split-view';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, settle, slot } from '../support/render';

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

  test('moves focus into the new panel when the window changes width', async () => {
    try {
      await page.viewport(390, 700);
      const screen = await renderIn(design, <Page />);
      await screen.getByRole('button', { name: 'Meridiaan' }).click();
      await screen.getByRole('button', { name: 'Captain' }).click();
      await page.viewport(1280, 720);
      const panel = screen.getByRole('complementary', { name: 'Details' });
      await expect.element(panel).toBeVisible();
      await expect.element(panel.getByRole('heading', { name: 'Details' })).toHaveFocus();
      await page.viewport(390, 700);
      const drawer = screen.getByRole('dialog', { name: 'Details' });
      await expect.element(drawer).toBeVisible();
      await expect.element(drawer.getByRole('button', { name: 'Close', exact: true })).toHaveFocus();
    } finally {
      await page.viewport(1280, 720);
    }
  });

  test('does not take focus from outside on a narrower window', async () => {
    try {
      const screen = await renderIn(design, <Page />);
      const opener = screen.getByRole('button', { name: 'Meridiaan' });
      await opener.click();
      await expect.element(opener).toHaveFocus();
      const focused = opener.element();
      await page.viewport(390, 700);
      await expect.element(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();
      await settle();
      expect(document.activeElement).toBe(focused);
    } finally {
      await page.viewport(1280, 720);
    }
  });

  test('gives the focus back to the row that opened it, also when its pane takes the place of the list', async () => {
    await page.viewport(390, 700);
    function Panes(): React.ReactElement {
      const [open, setOpen] = React.useState(false);
      const list = { id: 'list', label: 'List', children: <Button onClick={() => setOpen(true)}>Meridiaan</Button> };
      const panel = (
        <SidePanel open onClose={() => setOpen(false)} title="Details">
          <Button>Captain</Button>
        </SidePanel>
      );
      return (
        <div style={{ height: 600 }}>
          <SplitView
            shown={open ? 'ship' : 'list'}
            panes={[list, open && { id: 'ship', label: 'Ship', size: 'md', children: panel }]}
          />
        </div>
      );
    }
    try {
      const screen = await renderIn(design, <Panes />);
      const row = screen.getByRole('button', { name: 'Meridiaan' });
      await row.click();
      await expect.element(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();
      await userEvent.keyboard('{Escape}');
      await expect.poll(() => document.activeElement).toBe(row.element());
    } finally {
      await page.viewport(1280, 720);
    }
  });

  test('keeps the title, the actions and the cross in 320 pixels with German words', async () => {
    const onClose = vi.fn();
    const screen = await renderIn(
      design,
      <div style={{ width: 320, height: 400 }}>
        <SidePanel
          open
          onClose={onClose}
          size="lg"
          title="Donaudampfschifffahrtsgesellschaftskapitän"
          description="Geschwindigkeitsbegrenzungsaufhebungsschilder"
          actions={<IconButton label="Kopieren" icon={<svg viewBox="0 0 24 24" />} />}
          footer={
            <>
              <Button>Zurücksetzen und verwerfen</Button>
              <Button variant="primary">Änderungen speichern</Button>
            </>
          }
        >
          <div style={{ height: 900 }}>Lang</div>
        </SidePanel>
      </div>,
    );
    const right = slot('side-panel').getBoundingClientRect().right + 1;
    expect(right).toBeLessThanOrEqual(322);
    for (const name of ['title', 'description', 'actions', 'footer', 'body']) {
      const part = slot(`side-panel-${name}`);
      expect(part.getBoundingClientRect().right, name).toBeLessThanOrEqual(right);
      if (name !== 'actions') expect(part.scrollWidth, name).toBeLessThanOrEqual(part.clientWidth + 1);
    }
    for (const button of slot('side-panel-footer').children)
      expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(right);
    expect(slot('side-panel-footer').getBoundingClientRect().bottom).toBeLessThanOrEqual(401);
    await screen.getByRole('button', { name: 'Close' }).click();
    expect(onClose).toHaveBeenCalledOnce();
  });
});

/** What no design decides, in the bare one. */
const plain = designs.at(-1)!;

describe('SidePanel', () => {
  function Rows(): React.ReactElement {
    const [rows, setRows] = React.useState(['Alve', 'Bode', 'Cor']);
    const [open, setOpen] = React.useState<string | null>(null);
    return (
      <main style={{ height: 300 }}>
        {rows.map((row) => (
          <button key={row} type="button" onClick={() => setOpen(row)}>
            {row}
          </button>
        ))}
        <SidePanel open={open !== null} onClose={() => setOpen(null)} title={open}>
          <button
            type="button"
            onClick={() => {
              setRows(rows.filter((row) => row !== open));
              setOpen(null);
            }}
          >
            Delete
          </button>
        </SidePanel>
      </main>
    );
  }
  const focused = (): string | null | undefined => document.activeElement?.textContent;

  test('goes back to where people were last, and not to where they were when it opened', async () => {
    const screen = await renderIn(plain, <Rows />);
    await screen.getByRole('button', { name: 'Alve' }).click();
    await screen.getByRole('button', { name: 'Cor' }).click();
    (screen.getByRole('button', { name: 'Delete' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Escape}');
    await expect.poll(focused).toBe('Cor');
  });

  test('leaves the focus near by when the row is gone too', async () => {
    const screen = await renderIn(plain, <Rows />);
    await screen.getByRole('button', { name: 'Bode' }).click();
    await screen.getByRole('button', { name: 'Delete' }).click();
    await expect.poll(focused).toBe('Cor');
  });

  test('closes with Escape only from inside, and not when something in it took the key', async () => {
    const onClose = vi.fn();
    const onKeyDown = vi.fn();
    const screen = await renderIn(
      plain,
      <>
        <button type="button">Outside</button>
        <SidePanel open onClose={onClose} title="Details" onKeyDown={onKeyDown}>
          <input aria-label="Search" onKeyDown={(event) => event.key === 'Escape' && event.preventDefault()} />
          <button type="button">Inside</button>
        </SidePanel>
      </>,
    );
    await screen.getByRole('button', { name: 'Outside' }).click();
    await userEvent.keyboard('{Escape}');
    await screen.getByRole('textbox').click();
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalledOnce();
    await screen.getByRole('button', { name: 'Inside' }).click();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('passes on what the app gives, beside the page and on a phone', async () => {
    const props = {
      title: 'Details',
      description: 'In the harbour',
      actions: <button type="button">Copy</button>,
      footer: 'Buttons',
      side: 'start',
      size: 'sm',
      id: 'facts',
      className: 'mine',
    } as const;
    const wide = vi.fn();
    const screen = await renderAgainIn(plain, <SidePanel open onClose={() => undefined} {...props} ref={wide} />);
    expect(wide).toHaveBeenLastCalledWith(slot('side-panel'));
    expect(slot('side-panel')).toMatchObject({ id: 'facts', className: 'mine' });
    expect(slot('side-panel').dataset).toMatchObject({ side: 'start', size: 'sm' });
    expect(slot('side-panel').getBoundingClientRect().width).toBe(256);
    await screen.unmount();

    await page.viewport(390, 700);
    const narrow = vi.fn();
    const onClose = vi.fn();
    const phone = await renderIn(plain, <SidePanel open onClose={onClose} {...props} ref={narrow} />);
    await expect.element(phone.getByRole('dialog', { name: 'Details' })).toBeVisible();
    expect(narrow).toHaveBeenLastCalledWith(document.querySelector('#facts'));
    expect(document.querySelector('#facts')!.className).toBe('mine');
    await expect.element(phone.getByText('In the harbour')).toBeVisible();
    await expect.element(phone.getByText('Copy')).toBeVisible();
    await expect.element(phone.getByText('Buttons')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('has no style in the HTML of a server, and nothing when it is closed', () => {
    const html = (open: boolean): string =>
      renderToString(
        <DesignProvider design={plain}>
          <SidePanel open={open} onClose={() => undefined} title="Details" />
        </DesignProvider>,
      );
    expect(html(true)).toContain('Details');
    expect(html(true)).not.toMatch(/data-slot="side-panel[^>]*style=/);
    expect(html(false)).not.toContain('Details');
  });
});
