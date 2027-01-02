import {
  Button,
  type DesignDefinition,
  DesignProvider,
  FileIcon,
  IconButton,
  type IdSet,
  Menu,
  MenuItem,
  only,
} from '@helico-tech/ui';
import { CollectionGrid, type CollectionGridProps } from '@helico-tech/ui/list';
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { hydrate, pressTab, renderAgainIn, renderIn, settle, slot, slots } from '../support/render';
import { takeConsoleMessages } from '../support/setup';

interface File {
  id: string;
  name: string;
}
const makeFiles = (count: number): File[] =>
  Array.from({ length: count }, (_, index) => ({ id: `f${index}`, name: `File ${index}` }));
const ten = makeFiles(10);
const thousands = makeFiles(10_000);

/** Three columns, whatever room a design leaves: 3 × 120 and gaps in 440 px. */
function Grid({ height, ...props }: Partial<CollectionGridProps<File>> & { height?: number }): React.ReactElement {
  return (
    <div style={{ width: 440, height }}>
      <CollectionGrid<File>
        label="Files"
        items={ten}
        getKey={({ id }) => id}
        getName={({ name }) => name}
        renderItem={() => ({ media: <svg viewBox="0 0 1 1" width="32" height="32" /> })}
        fill={height !== undefined}
        {...props}
      />
    </div>
  );
}
const nameOf = (element: Element | null | undefined): string | null | undefined =>
  element?.querySelector('[data-slot="collection-grid-title"]')?.textContent;
const item = (name: string): HTMLElement => slots('collection-grid-item').find((one) => nameOf(one) === name)!;
const focused = (): string | null | undefined => nameOf(document.activeElement);
const chosen = (): (string | null | undefined)[] =>
  slots('collection-grid-item')
    .filter((one) => one.getAttribute('aria-selected') === 'true')
    .map(nameOf);
const columnsNow = (): number => getComputedStyle(slot('collection-grid')).gridTemplateColumns.split(' ').length;
const files = (...numbers: number[]): string[] => numbers.map((number) => `File ${number}`);

/** What a mouse does, in pixels of the window. */
async function pointer(type: string, x: number, y: number, more: PointerEventInit = {}): Promise<void> {
  const target = type === 'pointerdown' ? (document.elementFromPoint(x, y) ?? document.body) : document.body;
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      pointerId: 1,
      pointerType: 'mouse',
      isPrimary: true,
      button: type === 'pointermove' ? -1 : 0,
      ...more,
    }),
  );
  // React goes on after the event.
  await settle(0);
}
/** A script cannot capture the pointer of an event that it made. */
const allowScriptedPointer = (): void => {
  vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
};
/** From the ground right below the last item up to the middle of an item. */
const ground = (): { x: number; y: number } => {
  const last = slots('collection-grid-item').at(-1)!.getBoundingClientRect();
  const grid = slot('collection-grid').getBoundingClientRect();
  return { x: grid.right - 20, y: last.bottom - 4 };
};
const middle = (element: Element): { x: number; y: number } => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

describe.each(designs)('CollectionGrid in $id', (design) => {
  test('starts at a remembered item before focus enters the grid', async () => {
    const onActiveIdChange = vi.fn();
    await renderIn(design, <Grid defaultActiveId="f5" onActiveIdChange={onActiveIdChange} />);
    expect(item('File 5').tabIndex).toBe(0);
    expect(onActiveIdChange).not.toHaveBeenCalled();
    item('File 5').focus();
    expect(focused()).toBe('File 5');
    await userEvent.keyboard('{ArrowLeft}');
    expect(onActiveIdChange).toHaveBeenLastCalledWith('f4');
  });

  test('is one stop of Tab, and the arrow keys go both ways', async () => {
    await renderIn(
      design,
      <>
        <Grid />
        <Button>Next</Button>
      </>,
    );
    expect(columnsNow()).toBe(3);
    await pressTab();
    expect(focused()).toBe('File 0');
    const walk = [
      ['ArrowRight', 'File 1'],
      ['ArrowDown', 'File 4'],
      ['ArrowDown', 'File 7'],
      // The last row is too short, and Up goes back to the same column.
      ['ArrowDown', 'File 9'],
      ['ArrowUp', 'File 7'],
      ['ArrowLeft', 'File 6'],
      ['ArrowLeft', 'File 5'],
      ['End', 'File 9'],
      ['ArrowRight', 'File 9'],
      ['Home', 'File 0'],
      ['ArrowUp', 'File 0'],
    ] as const;
    for (const [key, name] of walk) {
      // oxlint-disable-next-line no-await-in-loop -- One key after the other.
      await userEvent.keyboard(`{${key}}`);
      expect(focused(), key).toBe(name);
    }
    await pressTab();
    expect(document.activeElement?.textContent).toBe('Next');
  });

  test('is mirrored from right to left', async () => {
    await renderIn(design, <Grid />, { direction: 'rtl' });
    await pressTab();
    await userEvent.keyboard('{ArrowLeft}{ArrowDown}');
    expect(focused()).toBe('File 4');
    expect(item('File 1').getBoundingClientRect().left).toBeLessThan(item('File 0').getBoundingClientRect().left);
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('File 3');
  });

  test('goes to a name that people type, and says what it is to screen readers', async () => {
    const names = [
      { id: 'constructor', name: 'Quay plan' },
      { id: 'b', name: 'Crane' },
      { id: 'c', name: 'Quay 7' },
    ];
    await renderIn(design, <Grid items={names} selectionMode="multiple" />);
    await pressTab();
    await userEvent.keyboard('quay 7');
    expect(focused()).toBe('Quay 7');
    await expect.element(page.getByRole('grid', { name: 'Files' })).toHaveAttribute('aria-rowcount', '3');
    expect(document.activeElement?.getAttribute('aria-rowindex')).toBe('3');
    expect(chosen()).toEqual(['Quay 7']);
  });

  test('chooses as a list does, with keys and presses', async () => {
    const onSelectionChange = vi.fn<(selection: IdSet) => void>();
    await renderIn(design, <Grid selectionMode="multiple" onSelectionChange={onSelectionChange} />);
    await userEvent.click(item('File 1'));
    expect(chosen()).toEqual(files(1));
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(chosen()).toEqual(files(1, 2, 3, 4));
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect(chosen()).toEqual(files(1, 2, 3));
    await userEvent.click(item('File 8'), { modifiers: ['ControlOrMeta'] });
    expect(chosen()).toEqual(files(1, 2, 3, 8));
    await userEvent.keyboard(' ');
    expect(chosen()).toEqual(files(1, 2, 3));
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(chosen()).toHaveLength(10);
    expect([...onSelectionChange.mock.lastCall![0].ids]).toHaveLength(10);
    // Beside the items.
    const { x, y } = ground();
    const { left, top } = slot('collection-grid').getBoundingClientRect();
    await userEvent.click(slot('collection-grid'), { position: { x: x - left, y: y - top } });
    expect(chosen()).toEqual([]);
    // And the keys go on where they were.
    expect(focused()).toBe('File 8');
  });

  test('opens with Enter or a double press, and with one press where that does not choose', async () => {
    const onOpen = vi.fn<(file: File) => void>();
    const opened = (): string[] => onOpen.mock.calls.map(([{ name }]) => name);
    const isDisabled = ({ id }: File): boolean => id === 'f3';
    const screen = await renderAgainIn(
      design,
      <Grid selectionMode="multiple" onOpen={onOpen} isDisabled={isDisabled} />,
    );
    await userEvent.click(item('File 2'));
    expect(opened()).toEqual([]);
    await userEvent.keyboard('{Enter}');
    await userEvent.dblClick(item('File 4'));
    await userEvent.dblClick(item('File 3'), { force: true });
    await userEvent.keyboard('{Enter}');
    expect(opened()).toEqual(files(2, 4));
    expect(chosen()).toEqual(files(4));
    await screen.rerender(<Grid onOpen={onOpen} isDisabled={isDisabled} />);
    await userEvent.click(item('File 5'));
    expect(opened()).toEqual(files(2, 4, 5));
  });

  test('has boxes, and then a press opens', async () => {
    const onOpen = vi.fn();
    await renderIn(design, <Grid selectionMode="multiple" boxes onOpen={onOpen} />);
    await userEvent.click(page.getByRole('checkbox', { name: 'Select File 1' }));
    expect(onOpen).not.toHaveBeenCalled();
    expect(chosen()).toEqual(files(1));
    await userEvent.click(item('File 2'));
    expect(onOpen).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{ArrowRight} ');
    expect(chosen()).toEqual(files(1, 3));
    await userEvent.keyboard('{Escape}');
    expect(chosen()).toEqual([]);
  });

  test('shows the menu of an item only while people are at it, and it moves nothing', async () => {
    const onOpen = vi.fn();
    const grid = (hasMenu: boolean): React.ReactElement => (
      <Grid
        items={ten.slice(0, 3)}
        selectionMode="multiple"
        boxes
        onOpen={onOpen}
        renderItem={({ name }) => ({
          media: '',
          actions: hasMenu && (
            <Menu trigger={<IconButton label={`More for ${name}`} icon={<svg />} tooltip={false} />}>
              <MenuItem>Download</MenuItem>
            </Menu>
          ),
        })}
      />
    );
    const places = (): number[] =>
      slots('collection-grid-title').flatMap((one) => {
        const { top, left, height } = one.getBoundingClientRect();
        return [top, left, height];
      });
    const screen = await renderAgainIn(design, grid(false));
    expect(document.querySelector('[data-slot="collection-grid-actions"]')).toBeNull();
    const before = places();
    await screen.rerender(grid(true));
    expect(places()).toEqual(before);

    const shown = (): string[] =>
      slots('collection-grid-actions').flatMap((one) =>
        getComputedStyle(one).opacity === '1' ? [nameOf(one.closest('[role="row"]'))!] : [],
      );
    await userEvent.unhover(slot('collection-grid'));
    await expect.poll(shown).toEqual([]);
    const own = item('File 1').getBoundingClientRect();
    const box = item('File 1').querySelector('[data-slot="collection-grid-select"]')!.getBoundingClientRect();
    const menu = item('File 1').querySelector('[data-slot="collection-grid-actions"]')!.getBoundingClientRect();
    expect(menu.left).toBeGreaterThanOrEqual(box.right);
    expect(own.right - menu.right).toBeLessThanOrEqual(16);
    expect(menu.top - own.top).toBeLessThanOrEqual(16);

    await userEvent.hover(item('File 1'));
    await expect.poll(shown).toEqual(files(1));
    await userEvent.click(page.getByRole('button', { name: 'More for File 1' }));
    await expect.element(page.getByRole('menuitem', { name: 'Download' })).toBeVisible();
    // The pointer is in the menu now.
    await userEvent.hover(page.getByRole('menuitem', { name: 'Download' }));
    expect(shown()).toEqual(files(1));
    await userEvent.keyboard('{Escape}');
    expect(onOpen).not.toHaveBeenCalled();
    await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();

    await userEvent.click(page.getByRole('checkbox', { name: 'Select File 2' }));
    await userEvent.unhover(slot('collection-grid'));
    await expect.poll(shown).toContain('File 2');
    // From the box to its item, and then the choice goes.
    await userEvent.keyboard('{Escape}{Escape}{Home}');
    await expect.poll(focused).toBe('File 0');
    await expect.poll(shown).toEqual(files(0));
    expect(chosen()).toEqual([]);
  });

  test('a box that people draw chooses, and Escape gives the old choice back', async () => {
    allowScriptedPointer();
    await renderIn(design, <Grid selectionMode="multiple" />);
    await userEvent.click(item('File 0'));
    const from = ground();
    const to = middle(item('File 5'));
    await pointer('pointerdown', from.x, from.y);
    await pointer('pointermove', from.x - 1, from.y);
    await settle();
    expect(document.querySelector('[data-slot="collection-grid-box"]')).toBeNull();
    await pointer('pointermove', to.x, to.y);
    await expect.poll(chosen).toEqual(files(5, 8));
    await expect.poll(() => slot('collection-grid-box').getBoundingClientRect().width).toBeGreaterThan(30);
    const further = middle(item('File 4'));
    await pointer('pointermove', further.x, further.y);
    await expect.poll(chosen).toEqual(files(4, 5, 7, 8));
    await userEvent.keyboard('{Escape}');
    await expect.poll(chosen).toEqual(files(0));
    expect(document.querySelector('[data-slot="collection-grid-box"]')).toBeNull();
    await pointer('pointermove', to.x, to.y);
    await pointer('pointerup', to.x, to.y);
    await settle();
    expect(chosen()).toEqual(files(0));
    // With Shift it comes to the others, and the keys go on from there.
    await pointer('pointerdown', from.x, from.y, { shiftKey: true });
    await pointer('pointermove', to.x, to.y);
    await pointer('pointerup', to.x, to.y);
    await expect.poll(chosen).toEqual(files(0, 5, 8));
    await expect.poll(focused).toBe('File 5');
  });

  test('renames in place, and the keys are back at the item', async () => {
    const onCommit = vi.fn<(file: File, name: string) => void>();
    const onOpen = vi.fn();
    await renderIn(design, <Grid selectionMode="multiple" onOpen={onOpen} rename={{ onCommit }} />);
    await userEvent.click(item('File 1'));
    await userEvent.keyboard('{F2}');
    await userEvent.keyboard('Plan b{Home}{ArrowRight} {Enter}');
    expect(onCommit.mock.calls.map(([{ id }, name]) => [id, name])).toEqual([['f1', 'P lan b']]);
    await expect.poll(focused).toBe('File 1');
    await userEvent.keyboard('{F2}x{Escape}');
    await expect.poll(focused).toBe('File 1');
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    expect(chosen()).toEqual(files(1));
  });

  test('shows the end of names that differ only there, on two lines', async () => {
    const names = [
      'Mooring winch 0001.svg',
      'Mooring winch 0002.svg',
      'Rietgans starboard shell plating thickness survey – forward section 0002 A.svg',
      'Rietgans starboard shell plating thickness survey – forward section 0002 B.svg',
    ];
    await renderIn(
      design,
      <Grid
        items={names.map((name, index) => ({ id: `f${index}`, name }))}
        renderItem={() => ({ media: '' })}
        itemSize={100}
      />,
    );
    const ends = slots('collection-grid-name').map((name) => {
      const [start, end] = [...name.children] as [HTMLElement, HTMLElement];
      expect(end.scrollWidth).toBeLessThanOrEqual(end.clientWidth);
      const title = name.parentElement!.getBoundingClientRect();
      expect(end.getBoundingClientRect().bottom).toBeLessThanOrEqual(title.bottom + 1);
      expect(end.getBoundingClientRect().top).toBeGreaterThanOrEqual(title.top);
      expect(title.height).toBeLessThan(3 * start.getBoundingClientRect().height);
      return end.textContent;
    });
    expect(ends).toEqual(['0001.svg', '0002.svg', '0002 A.svg', '0002 B.svg']);
    // People who hear the page get the name once, and whole.
    for (const name of names) expect(page.getByRole('row', { name, exact: true }).elements()).toHaveLength(1);
  });

  test('starts a new row for each group', async () => {
    const of = ({ id }: File): string => (Number(id.slice(1)) < 4 ? 'May' : 'June');
    await renderIn(design, <Grid items={ten.slice(0, 7)} groups={{ of }} />);
    expect(slots('collection-grid-group').map((one) => one.textContent)).toEqual(['May', 'June']);
    expect(item('File 4').getBoundingClientRect().left).toBeCloseTo(item('File 0').getBoundingClientRect().left, 0);
    await expect.element(page.getByRole('row', { name: 'File 4' })).toHaveAccessibleDescription('June');
    await pressTab();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(focused()).toBe('File 3');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toBe('File 5');
  });

  test('has only the visible ones of 10,000 in the page', async () => {
    await renderIn(design, <Grid height={400} items={thousands} selectionMode="multiple" />);
    await expect.poll(() => slots('collection-grid-item').length).toBeLessThan(120);
    await expect.poll(() => slot('collection-grid').scrollHeight).toBeGreaterThan(200_000);
    await userEvent.click(item('File 1'));
    await userEvent.keyboard('{End}');
    await expect.poll(focused).toBe('File 9999');
    await expect.element(page.getByRole('row', { name: 'File 9999' })).toBeInViewport();
    await userEvent.keyboard('{PageUp}');
    await settle();
    expect(Number(focused()!.slice(5))).toBeGreaterThan(9900);
    expect((9999 - Number(focused()!.slice(5))) % 3).toBe(0);
    await userEvent.keyboard('{Home}{Shift>}{End}{/Shift}');
    await expect.poll(() => document.querySelector('[role="status"]')?.textContent).toBe('Selected: all 10,000');
  });
});

const [design] = designs as [DesignDefinition];

test.each(packagedDesigns)(
  'the icon of a file fills its place in $id, and follows the size of the items',
  async (one) => {
    const grid = (itemSize: number): React.ReactElement => (
      <Grid itemSize={itemSize} renderItem={({ name }) => ({ media: <FileIcon name={name} decorative /> })} />
    );
    const screen = await renderAgainIn(one, grid(100));
    for (const itemSize of [100, 200]) {
      // oxlint-disable-next-line no-await-in-loop -- One size after the other.
      await screen.rerender(grid(itemSize));
      const place = slots('collection-grid-media')[0]!.getBoundingClientRect();
      const icon = slots('file-icon')[0]!.getBoundingClientRect();
      expect(icon.height).toBeGreaterThan(place.height * 0.7);
      expect(icon.height).toBeLessThanOrEqual(place.height + 1);
    }
  },
);

test('a box scrolls at the edge, and has what went out of the page', async () => {
  allowScriptedPointer();
  const onSelectionChange = vi.fn<(selection: IdSet) => void>();
  await renderIn(
    design,
    <Grid height={400} items={thousands} selectionMode="multiple" onSelectionChange={onSelectionChange} />,
  );
  const grid = slot('collection-grid');
  const place = grid.getBoundingClientRect();
  const from = middle(item('File 1'));
  await pointer('pointerdown', from.x, from.y);
  await pointer('pointermove', place.right - 10, place.bottom + 60);
  await expect.poll(() => grid.scrollTop, { timeout: 5000 }).toBeGreaterThan(2500);
  await pointer('pointermove', place.right - 10, place.top + 200);
  await settle();
  await pointer('pointerup', place.right - 10, place.top + 200);
  const ids = [...onSelectionChange.mock.lastCall![0].ids].map((id) => Number(id.slice(1))).toSorted((a, b) => a - b);
  expect(ids[0]).toBe(1);
  // Two of the three columns, without a gap.
  expect(ids.slice(0, 20)).toEqual(Array.from({ length: 10 }, (_, row) => [row * 3 + 1, row * 3 + 2]).flat());
  expect(ids).toHaveLength(2 * (Math.floor(ids.at(-1)! / 3) + 1));
  expect(ids.length).toBeGreaterThan(20);
});

test('a zoom keeps what people saw first, and a field with words in it', async () => {
  const grid = (itemSize: number): React.ReactElement => (
    <Grid height={400} items={thousands} itemSize={itemSize} rename={{ onCommit: () => {} }} />
  );
  const screen = await renderAgainIn(design, grid(120));
  const root = slot('collection-grid');
  const firstInSight = (): number => {
    const { top } = root.getBoundingClientRect();
    const one = slots('collection-grid-item').find((element) => element.getBoundingClientRect().bottom > top + 20);
    return Number(nameOf(one)?.slice(5));
  };
  root.scrollTop = 100_000;
  await settle();
  await expect.poll(firstInSight).toBeGreaterThan(1000);
  const before = firstInSight();
  await screen.rerender(grid(60));
  await expect.poll(columnsNow).toBe(6);
  await expect.poll(() => Math.abs(firstInSight() - before)).toBeLessThanOrEqual(6);
  await userEvent.click(slots('collection-grid-item').find((one) => nameOf(one) === `File ${before + 12}`)!);
  await userEvent.keyboard('{F2}Words');
  await screen.rerender(grid(120));
  await expect.poll(columnsNow).toBe(3);
  await settle();
  expect(document.activeElement).toBeInstanceOf(HTMLInputElement);
  expect((document.activeElement as HTMLInputElement).value).toBe('Words');
});

test.each(['', ' and a strict content policy'])('the browser makes the columns after a server%s', async (policy) => {
  const app = (
    <DesignProvider design={design}>
      <Grid items={thousands} itemSize={80} />
    </DesignProvider>
  );
  await renderIn(design, <div data-testid="page" />);
  const place = page.getByTestId('page').element();
  place.innerHTML = renderToString(app);
  expect(slots('collection-grid-item')).toHaveLength(24);
  if (policy) {
    for (const element of place.querySelectorAll('[style]')) element.removeAttribute('style');
    // The width is a style of this test.
    slot('collection-grid').parentElement!.style.width = '440px';
  } else expect(columnsNow()).toBe(5);
  const root = await hydrate(place, app);
  await expect.poll(columnsNow).toBe(5);
  await pressTab();
  await userEvent.keyboard('{ArrowRight}{ArrowDown}');
  expect(focused()).toBe('File 6');
  // React only sees that the HTML is not what it made.
  for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
  root.unmount();
});

test('a finger opens with one press, and draws no box', async () => {
  allowScriptedPointer();
  const onOpen = vi.fn();
  await renderIn(design, <Grid selectionMode="multiple" onOpen={onOpen} />);
  const from = middle(item('File 0'));
  const to = middle(item('File 4'));
  await pointer('pointerdown', from.x, from.y, { pointerType: 'touch' });
  await pointer('pointermove', to.x, to.y, { pointerType: 'touch' });
  await settle();
  expect(document.querySelector('[data-slot="collection-grid-box"]')).toBeNull();
  await pointer('pointerup', to.x, to.y, { pointerType: 'touch' });
  item('File 0').click();
  await expect.poll(chosen).toEqual(files(0));
  expect(onOpen).toHaveBeenCalledTimes(1);
});

const composing = (key: string): KeyboardEvent =>
  new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true });

test('the keys of an input method do not end a new name', async () => {
  const onCommit = vi.fn();
  await renderIn(design, <Grid rename={{ onCommit }} />);
  await pressTab();
  await userEvent.keyboard('{F2}New');
  const field = document.activeElement!;
  for (const key of ['Escape', 'Enter', 'ArrowDown']) field.dispatchEvent(composing(key));
  await settle();
  expect(document.activeElement).toBe(field);
  expect(onCommit).not.toHaveBeenCalled();
});

test.each(['pointercancel', 'lostpointercapture', 'blur'])(
  '%s gives the old choice back and ends the scrolling',
  async (type) => {
    allowScriptedPointer();
    await renderIn(
      design,
      <Grid height={300} items={thousands} selectionMode="multiple" defaultSelection={only('f0')} />,
    );
    const grid = slot('collection-grid');
    const { right, bottom } = grid.getBoundingClientRect();
    const from = middle(item('File 1'));
    await pointer('pointerdown', from.x, from.y);
    await pointer('pointermove', right - 10, bottom + 80);
    await expect.poll(() => grid.scrollTop).toBeGreaterThan(100);
    if (type === 'blur') window.dispatchEvent(new Event('blur'));
    else if (type === 'pointercancel') await pointer(type, right - 10, bottom + 80);
    else grid.dispatchEvent(new PointerEvent(type, { pointerId: 1, bubbles: true }));
    await settle();
    const top = grid.scrollTop;
    expect(document.querySelector('[data-slot="collection-grid-box"]')).toBeNull();
    await pointer('pointermove', right - 20, bottom + 90);
    await settle(200);
    expect(grid.scrollTop).toBe(top);
    await pointer('pointerup', right - 20, bottom + 90);
    grid.scrollTop = 0;
    await expect.poll(chosen).toEqual(files(0));
  },
);

test('keeps a column only while people go up and down', async () => {
  const screen = await renderAgainIn(design, <Grid itemSize={60} />);
  expect(columnsNow()).toBe(6);
  await pressTab();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
  expect(focused()).toBe('File 4');
  await screen.rerender(<Grid />);
  await expect.poll(columnsNow).toBe(3);
  await userEvent.keyboard('{ArrowDown}');
  expect(focused()).toBe('File 7');
  // Down the last column to the short row, and back to it with a press or with letters.
  await userEvent.keyboard('{Home}{ArrowRight}{ArrowRight}{ArrowDown}{ArrowDown}{ArrowDown}');
  expect(focused()).toBe('File 9');
  await userEvent.click(item('File 0'));
  await userEvent.click(item('File 9'));
  await userEvent.keyboard('{ArrowUp}');
  expect(focused()).toBe('File 6');
});

test('a new name ends when its file goes away, and is not saved', async () => {
  const onCommit = vi.fn();
  const onRenamingChange = vi.fn();
  const grid = (items: File[]): React.ReactElement => (
    <Grid items={items} rename={{ onCommit }} onRenamingChange={onRenamingChange} />
  );
  const screen = await renderAgainIn(design, grid(ten));
  await userEvent.click(item('File 2'));
  await userEvent.keyboard('{F2}Draft');
  await screen.rerender(grid(ten.filter(({ id }) => id !== 'f2')));
  await expect.poll(focused).toBe('File 3');
  await screen.rerender(grid(ten));
  await settle();
  expect(focused()).toBe('File 3');
  expect(document.querySelector('input')).toBeNull();
  expect(onCommit).not.toHaveBeenCalled();
  expect(onRenamingChange.mock.calls).toEqual([['f2'], [null]]);
});

test('a new name waits for a file that still has to come', async () => {
  const grid = (items: File[]): React.ReactElement => (
    <Grid items={items} rename={{ onCommit: () => {} }} renaming="f9" />
  );
  const screen = await renderAgainIn(design, grid(ten.slice(0, 9)));
  await screen.rerender(grid(ten));
  await expect.poll(() => document.querySelector('input')?.value).toBe('File 9');
});

test('the keys start at the first chosen file, also when it is not in the page yet', async () => {
  await renderIn(
    design,
    <Grid height={300} items={thousands} selectionMode="multiple" defaultSelection={only('f6000', 'f7000')} />,
  );
  await pressTab();
  expect(focused()).toBe('File 6000');
  await expect
    .poll(() => {
      const { top, bottom } = slot('collection-grid').getBoundingClientRect();
      const own = item('File 6000').getBoundingClientRect();
      return own.top >= top - 1 && own.bottom <= bottom + 1;
    })
    .toBe(true);
});

test('says the group where people come in it', async () => {
  const of = ({ id }: File): string => (Number(id.slice(1)) < 3 ? 'First' : 'Second');
  await renderIn(design, <Grid height={300} items={thousands} groups={{ of }} />);
  await pressTab();
  await userEvent.keyboard('{ArrowRight}{ArrowDown}');
  expect(focused()).toBe('File 4');
  await expect.element(page.elementLocator(document.activeElement!)).toHaveAccessibleDescription('Second');
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(page.elementLocator(document.activeElement!)).not.toHaveAccessibleDescription();
  // The name of the group is far above it.
  await userEvent.keyboard('{Home}{End}');
  await expect.poll(focused).toBe('File 9999');
  await expect.element(page.elementLocator(document.activeElement!)).toHaveAccessibleDescription('Second');
});

test('another key for the same files counts from then on', async () => {
  const onSelectionChange = vi.fn<(selection: IdSet) => void>();
  const grid = (start: string, off: string): React.ReactElement => (
    <Grid
      getKey={({ id }) => `${start}${id}`}
      isDisabled={({ id }) => id === off}
      selectionMode="multiple"
      onSelectionChange={onSelectionChange}
    />
  );
  const screen = await renderAgainIn(design, grid('a', 'f1'));
  await screen.rerender(grid('b', 'f2'));
  await userEvent.click(item('File 1'));
  await userEvent.click(item('File 2'), { force: true });
  expect(onSelectionChange.mock.calls).toEqual([[only('bf1')]]);
});

test('a new name that the search hides leaves the keys at the file that took its place', async () => {
  function Searched(): React.ReactElement {
    const [names, setNames] = React.useState<Record<string, string>>({});
    const items = ten.map(({ id, name }) => ({ id, name: names[id] ?? name }));
    return (
      <Grid
        items={items.filter(({ name }) => name.startsWith('File'))}
        rename={{ onCommit: async ({ id }, name) => setNames({ ...names, [id]: name }) }}
      />
    );
  }
  await renderIn(design, <Searched />);
  await userEvent.click(item('File 4'));
  await userEvent.keyboard('{F2}');
  await userEvent.keyboard('Plan{Enter}');
  await expect.poll(focused).toBe('File 5');
  await userEvent.keyboard('{ArrowRight}');
  expect(focused()).toBe('File 6');
});
