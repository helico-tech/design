import {
  Button,
  Card,
  Checkbox,
  Dialog,
  EmptyState,
  FormattedNumber,
  Link,
  MenuItem,
  Meter,
  StatusIcon,
  Switch,
  Table,
  type TableColumn,
  type TableSort,
} from '@helico-tech/ui';
import * as React from 'react';
import { describe, expect, test, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { pressTab, renderAgainIn, renderIn, settle, settleSize, slot, slots, sayTouch } from '../support/render';

interface Ship {
  name: string;
  seats: number | null;
  port: string;
}
const fleet: readonly Ship[] = [
  { name: 'Zilvermeeuw', seats: 450, port: 'Kråkvik' },
  { name: 'Tij', seats: null, port: 'Veldhaven' },
  { name: 'Meridiaan', seats: 900, port: 'Sundholm' },
];
const idOf = ({ name }: Ship): string => name;
const columns: readonly TableColumn<Ship>[] = [
  { id: 'name', header: 'Ship', cell: ({ name }) => name, sortBy: ({ name }) => name },
  {
    id: 'seats',
    header: 'Seats',
    cell: ({ seats }) => <FormattedNumber value={seats} />,
    sortBy: ({ seats }) => seats,
    align: 'end',
    footer: (rows) => rows.reduce((sum, { seats }) => sum + (seats ?? 0), 0),
  },
  { id: 'port', header: 'Port', cell: ({ port }) => port, hideBelow: 'md' },
  { id: 'call', header: 'Call', headerHidden: true, cell: ({ name }) => <Button size="sm">{`Call ${name}`}</Button> },
];
const names = (): (string | null)[] =>
  slots('table-cell')
    .filter((cell) => cell.matches('[data-row-header]'))
    .map((cell) => cell.textContent);
const table = (props: Partial<React.ComponentProps<typeof Table<Ship>>> = {}, width = 900): React.ReactElement => (
  <div style={{ width }}>
    <Table label="Fleet" columns={columns} rows={fleet} getRowId={idOf} {...props} />
  </div>
);

describe.each(designs)('Table in $id', (design) => {
  test.each([900, 320])('is a table with named rows and columns when it is %d wide', async (width) => {
    const screen = await renderIn(design, table({}, width));
    await expect.element(screen.getByRole('table', { name: 'Fleet' })).toBeVisible();
    await expect.element(screen.getByRole('columnheader', { name: 'Seats' })).toBeInTheDocument();
    await expect.element(screen.getByRole('rowheader', { name: 'Meridiaan' })).toBeVisible();
    expect(screen.getByRole('row').elements()).toHaveLength(5);
  });

  test('sorts by words and numbers, with what is missing last in both directions', async () => {
    const onSortChange = vi.fn();
    const screen = await renderIn(design, table({ onSortChange }));
    await screen.getByRole('button', { name: 'Seats' }).click();
    expect(names()).toEqual(['Zilvermeeuw', 'Meridiaan', 'Tij']);
    await expect.element(screen.getByRole('columnheader', { name: 'Seats' })).toHaveAttribute('aria-sort', 'ascending');
    await screen.getByRole('button', { name: 'Seats' }).click();
    expect(names()).toEqual(['Meridiaan', 'Zilvermeeuw', 'Tij']);
    expect(onSortChange).toHaveBeenLastCalledWith({ column: 'seats', direction: 'descending' });
    await screen.getByRole('button', { name: 'Ship' }).click();
    expect(names()).toEqual(['Meridiaan', 'Tij', 'Zilvermeeuw']);
  });

  test('keeps the order of a server', async () => {
    const screen = await renderIn(design, table({ sortRows: false, sort: { column: 'name', direction: 'ascending' } }));
    expect(names()).toEqual(['Zilvermeeuw', 'Tij', 'Meridiaan']);
    await screen.getByRole('button', { name: 'Seats' }).click();
    // The parent did not change it.
    await expect.element(screen.getByRole('columnheader', { name: 'Ship' })).toHaveAttribute('aria-sort', 'ascending');
  });

  test('a press anywhere in a row counts once, and one on a control in it does not', async () => {
    const onRowPress = vi.fn();
    const screen = await renderIn(design, table({ onRowPress, selected: 'Tij', stickyHeader: false }));
    await screen.getByRole('cell', { name: 'Kråkvik' }).click();
    expect(onRowPress.mock.calls.map(([row]) => (row as Ship).name)).toEqual(['Zilvermeeuw']);
    await screen.getByRole('button', { name: 'Meridiaan', exact: true }).click();
    expect(onRowPress).toHaveBeenCalledTimes(2);
    await screen.getByRole('button', { name: 'Call Tij' }).click();
    expect(onRowPress).toHaveBeenCalledTimes(2);
    await expect
      .element(screen.getByRole('button', { name: 'Tij', exact: true }))
      .toHaveAttribute('aria-current', 'true');
  });

  test('a press with a key or the middle button on a row that is a link opens a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const onRowPress = vi.fn();
    const screen = await renderIn(design, table({ rowHref: ({ name }) => `#${name}`, onRowPress }));
    const before = location.hash;
    const press = (type: string, how: MouseEventInit): boolean =>
      screen
        .getByRole('cell', { name: 'Kråkvik' })
        .element()
        .dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...how }));
    press('click', { metaKey: true });
    press('click', { ctrlKey: true });
    press('click', { shiftKey: true });
    press('auxclick', { button: 1 });
    const tab = [new URL('#Zilvermeeuw', document.baseURI).href, '_blank', 'noopener'];
    expect(open.mock.calls).toEqual([tab, tab, tab, tab]);
    // The middle button is no press, as on the link itself.
    expect(onRowPress.mock.calls.map(([row]) => (row as Ship).name)).toEqual(Array(3).fill('Zilvermeeuw'));
    // Or the browser begins to scroll with it, and the row hears nothing.
    expect(press('mousedown', { button: 1 })).toBe(false);
    expect(press('mousedown', { button: 0 })).toBe(true);
    // The other button opens the menu of the browser.
    press('auxclick', { button: 2 });
    expect(open).toHaveBeenCalledTimes(4);
    onRowPress.mockImplementation((_, event: React.MouseEvent) => event.preventDefault());
    press('click', { metaKey: true });
    expect(open).toHaveBeenCalledTimes(4);
    expect(location.hash).toBe(before);
    open.mockRestore();
  });

  test('the app hears which keys were down in a press anywhere in a row', async () => {
    const onRowPress = vi.fn();
    const screen = await renderIn(design, table({ onRowPress }));
    for (const key of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey'] as const) {
      screen
        .getByRole('cell', { name: 'Kråkvik' })
        .element()
        .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, [key]: true }));
      expect((onRowPress.mock.lastCall![1] as React.MouseEvent)[key], key).toBe(true);
    }
  });

  test('a press on words of a field, a fold or a text that people write is not a press on the row', async () => {
    const onRowPress = vi.fn();
    const own: readonly TableColumn<Ship>[] = [
      columns[0]!,
      {
        id: 'own',
        header: 'Own',
        cell: () => (
          <>
            <label htmlFor="berth">Berth</label>
            <input id="berth" />
            <details>
              <summary>More</summary>
              Nothing
            </details>
            <div contentEditable suppressContentEditableWarning>
              Notes
            </div>
            <span onClickCapture={(event) => event.preventDefault()}>Handled</span>
          </>
        ),
      },
    ];
    const screen = await renderIn(design, table({ columns: own, rows: fleet.slice(0, 1), onRowPress }));
    for (const words of ['Berth', 'More', 'Notes', 'Handled'])
      (screen.getByText(words, { exact: true }).element() as HTMLElement).click();
    expect(onRowPress).not.toHaveBeenCalled();
  });

  test('a press in a dialog that opened from a row is not a press on that row', async () => {
    const [outer, inner] = [vi.fn(), vi.fn()];
    const own: readonly TableColumn<Ship>[] = [
      columns[0]!,
      {
        id: 'own',
        header: 'Crossings',
        cell: () => (
          <Dialog title="Crossings" open>
            <Table
              label="Crossings"
              columns={[columns[0]!, { id: 'port', header: 'Port', cell: ({ port }) => port }]}
              rows={fleet.slice(1, 2)}
              getRowId={idOf}
              onRowPress={inner}
            />
          </Dialog>
        ),
      },
    ];
    const screen = await renderIn(design, table({ columns: own, rows: fleet.slice(0, 1), onRowPress: outer }));
    await expect.element(screen.getByRole('dialog')).toBeInTheDocument();
    slot('dialog').querySelector('td')!.click();
    expect(inner).toHaveBeenCalledOnce();
    expect(outer).not.toHaveBeenCalled();
  });

  test('a row has a menu about itself, for the other button, a finger and the keyboard', async () => {
    const [onSail, onRowPress] = [vi.fn(), vi.fn()];
    const rowMenu = ({ name }: Ship): React.ReactElement => (
      <MenuItem onClick={() => onSail(name)}>{`Sail with ${name}`}</MenuItem>
    );
    const screen = await renderIn(design, table({ rowMenu, onRowPress }));
    const row = slots('table-row')[1]!;
    await screen.getByText('Veldhaven').click({ button: 'right' });
    const item = page.getByRole('menuitem', { name: 'Sail with Tij' });
    await expect.element(item).toBeVisible();
    // Which row it is about shows, and nothing else does.
    expect(slots('table-row').map((one) => one.hasAttribute('data-popup-open'))).toEqual([false, true, false]);
    if (packagedDesigns.includes(design)) expect(getComputedStyle(row).outlineStyle).not.toBe('none');
    expect(slot('table-body').tagName).toBe('TBODY');
    await item.click();
    await expect.poll(() => slots('menu').length).toBe(0);
    expect(onSail.mock.calls).toEqual([['Tij']]);
    expect(onRowPress).not.toHaveBeenCalled();
    expect(row.hasAttribute('data-popup-open')).toBe(false);

    const button = screen.getByRole('button', { name: 'Meridiaan', exact: true });
    (button.element() as HTMLElement).focus();
    const { left, bottom } = button.element().getBoundingClientRect();
    button
      .element()
      .dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: left, clientY: bottom }),
      );
    await expect.element(page.getByRole('menuitem', { name: 'Sail with Meridiaan' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => slots('menu').length).toBe(0);
    await expect.element(button).toHaveFocus();

    // A long press sends no event of the other button in every browser.
    const cell = screen.getByText('Kråkvik').element();
    sayTouch('touchstart', cell, { x: left + 20, y: bottom });
    // Half a second of the usual one is the press itself, which is too little on a busy computer.
    await expect
      .element(page.getByRole('menuitem', { name: 'Sail with Zilvermeeuw' }), { timeout: 5000 })
      .toBeVisible();
  });

  test('without rows the menu is that of the browser', async () => {
    const rowMenu = vi.fn();
    const screen = await renderIn(design, table({ rowMenu, rows: [], empty: 'No ships' }));
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    screen.getByText('No ships').element().dispatchEvent(event);
    await settle();
    expect(event.defaultPrevented).toBe(false);
    expect(rowMenu).not.toHaveBeenCalled();
    expect(slots('menu')).toHaveLength(0);
  });

  test('new rows alone can make it too wide', async () => {
    const wide = (port: string): React.ReactElement =>
      table(
        {
          columns: [
            columns[0]!,
            { id: 'port', header: 'Port', cell: () => <span style={{ whiteSpace: 'nowrap' }}>{port}</span> },
          ],
          narrow: 'table',
        },
        320,
      );
    const screen = await renderAgainIn(design, wide('Tij'));
    await settleSize();
    expect('wide' in slot('table').dataset).toBe(false);
    await screen.rerender(wide('Veldhaven, Sundholm and Oosterbaai, and back again in the evening of the same day'));
    await expect.poll(() => 'wide' in slot('table').dataset).toBe(true);
  });

  test('people hear every name once: of a column that shows none, and of a value on a phone', async () => {
    const screen = await renderAgainIn(design, table());
    await expect.element(screen.getByRole('columnheader', { name: 'Call', exact: true })).toBeInTheDocument();
    await screen.rerender(table({}, 280));
    const seats = slots('table-cell').find((cell) => cell.dataset['label'] === 'Seats')!;
    // The words after the slash are what people hear: nothing.
    if (navigator.userAgent.includes('Chrome'))
      expect(getComputedStyle(seats, '::before').content).toBe('"Seats" / ""');
    // A column without a sum has no line below the blocks.
    const foot = [...slot('table-foot').querySelectorAll<HTMLElement>('[data-slot="table-cell"]')];
    expect(foot.map((cell) => cell.offsetHeight > 0)).toEqual([false, true, false, false]);
    // Rows that wait say nothing.
    await screen.rerender(table({ rows: [], loading: true }));
    expect(slots('table-row').map((row) => row.getAttribute('aria-hidden'))).toEqual(Array(5).fill('true'));
  });

  test('a third press sorts as the first one did', async () => {
    const onSortChange = vi.fn();
    const screen = await renderIn(design, table({ onSortChange }));
    for (let press = 0; press < 3; press += 1)
      // oxlint-disable-next-line no-await-in-loop -- One after the other.
      await screen.getByRole('button', { name: 'Ship' }).click();
    expect(onSortChange.mock.calls.map(([sort]) => (sort as TableSort).direction)).toEqual([
      'ascending',
      'descending',
      'ascending',
    ]);
  });

  test('a row that gets the focus does not stay behind the head', async () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ name: `Ship ${index}`, seats: index, port: 'Tij' }));
    const screen = await renderIn(design, <div>{table({ rows: many, fill: true, onRowPress: vi.fn() })}</div>);
    const box = slot('table');
    box.parentElement!.style.height = '200px';
    // The browser does this for a row that gets the focus. The row comes from below, and stops at the first place it can.
    box.scrollTop = box.scrollHeight;
    const link = screen.getByRole('button', { name: 'Ship 20', exact: true }).element() as HTMLElement;
    link.scrollIntoView({ block: 'start' });
    await settle();
    expect(link.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      slots('table-head-cell')[0]!.getBoundingClientRect().bottom - 1,
    );
  });

  test('adds up below the column, and says what is wrong with a row', async () => {
    const screen = await renderIn(
      design,
      table({ rowStatus: ({ name }) => (name === 'Tij' ? { tone: 'danger', struck: 'Out of service' } : undefined) }),
    );
    expect(slot('table-foot').textContent).toBe('1350');
    await expect.element(screen.getByRole('rowheader', { name: 'Tij Out of service' })).toBeVisible();
    expect(slots('table-row').map((row) => row.dataset['tone'])).toEqual(['neutral', 'danger', 'neutral']);
  });

  test('numbers stand at the end, below the name of their column', async () => {
    const screen = await renderIn(design, table());
    const right = (element: Element): number => element.getBoundingClientRect().right;
    const head = slots('table-head-cell').find((cell) => cell.dataset['align'] === 'end');
    const cell = slots('table-cell').find((one) => one.dataset['align'] === 'end');
    expect(right(cell!)).toBeCloseTo(right(head!));
    expect(getComputedStyle(cell!).textAlign).toBe('end');
    await screen.unmount();
  });

  test('on a phone the arrow stands behind each name that sorts, also of numbers', async () => {
    await renderIn(design, table({}, 320));
    expect(slots('table-sort')).toHaveLength(2);
    for (const button of slots('table-sort')) {
      const words = document.createRange();
      words.selectNodeContents(button.firstChild!);
      const arrow = button.querySelector('svg')!.getBoundingClientRect();
      expect(arrow.left, button.textContent).toBeGreaterThanOrEqual(words.getBoundingClientRect().right - 1);
    }
  });

  test('leaves out columns that have no room, and makes blocks of rows on a phone', async () => {
    const screen = await renderAgainIn(design, table({}, 600));
    expect(screen.getByText('Kråkvik').elements()[0]!.getBoundingClientRect().width).toBe(0);
    await screen.rerender(table({}, 280));
    expect(slot('table').scrollWidth).toBeLessThanOrEqual(280);
    const seats = slots('table-cell').find((cell) => cell.dataset['label'] === 'Seats');
    expect(getComputedStyle(seats!, '::before').content).toContain('Seats');
    // The names of the columns still sort.
    await screen.getByRole('button', { name: 'Seats' }).click();
    expect(names()[0]).toBe('Zilvermeeuw');
  });

  test('a head that stays stays, in the page and in a box', async () => {
    const many = Array.from({ length: 40 }, (_, index) => ({ name: `Ship ${index}`, seats: index, port: 'Tij' }));
    await renderIn(design, <div style={{ height: 200 }}>{table({ rows: many, fill: true })}</div>);
    const box = document.querySelector<HTMLElement>('[data-slot="table"]')!;
    box.parentElement!.style.height = '200px';
    box.scrollTop = 300;
    const [head] = slots('table-head-cell');
    expect(box.scrollTop).toBe(300);
    expect(head!.getBoundingClientRect().top).toBeCloseTo(box.getBoundingClientRect().top, 0);
  });

  test('loads without rows and with old ones, and says when there is nothing', async () => {
    const screen = await renderAgainIn(design, table({ rows: [], loading: true }));
    await expect.element(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    await expect.element(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(slots('skeleton').length).toBeGreaterThan(3);
    const [waiting] = slots('table-row');
    const { height } = waiting!.getBoundingClientRect();
    await screen.rerender(table({ loading: true, columns: columns.slice(0, 3) }));
    expect(slots('skeleton')).toHaveLength(0);
    // Nothing jumps when the first rows are there.
    expect(slots('table-row')[0]!.getBoundingClientRect().height).toBeCloseTo(height, 0);
    await screen.rerender(table({ rows: [] }));
    await expect.element(screen.getByText('Nothing here yet')).toBeVisible();
  });

  test('a press on what does something itself is not a press on the row, whatever is around the table', async () => {
    const [onRowPress, onCheck, onSwitch] = [vi.fn(), vi.fn(), vi.fn()];
    const own: readonly TableColumn<Ship>[] = [
      columns[0]!,
      { id: 'port', header: 'Port', cell: ({ port }) => port },
      {
        id: 'own',
        header: 'Own',
        cell: () => (
          <>
            <Checkbox aria-label="Choose" onCheckedChange={onCheck} />
            <Switch aria-label="Follow" onCheckedChange={onSwitch} />
            <Switch aria-label="Locked" disabled />
            {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- As an app may have it. */}
            <span tabIndex={0} role="slider" aria-label="Crew" aria-valuenow={3} aria-valuemin={0} aria-valuemax={9}>
              Crew
            </span>
            <Link href="#map">Map</Link>
          </>
        ),
      },
    ];
    const screen = await renderIn(
      design,
      // As the element of a dialog, which can have the focus itself.
      <div tabIndex={-1}>
        {table({ rows: fleet.slice(0, 1), columns: own, onRowPress, stickyHeader: false, narrow: 'table' })}
      </div>,
    );
    await screen.getByRole('checkbox', { name: 'Choose' }).click();
    await screen.getByRole('switch', { name: 'Follow' }).click();
    await screen.getByRole('switch', { name: 'Locked' }).click({ force: true });
    await screen.getByRole('slider', { name: 'Crew' }).click();
    await screen.getByRole('link', { name: 'Map' }).click();
    expect(onCheck).toHaveBeenCalledOnce();
    expect(onSwitch).toHaveBeenCalledOnce();
    expect(onRowPress).not.toHaveBeenCalled();
    await screen.getByRole('cell', { name: 'Kråkvik' }).click();
    expect(onRowPress).toHaveBeenCalledOnce();
    history.replaceState(null, '', location.pathname + location.search);
  });

  test('text that people select in a row does not open it, and text elsewhere is no reason not to', async () => {
    const onRowPress = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <p>Read this first</p>
        {table({ onRowPress })}
      </>,
    );
    const press = (): boolean =>
      screen
        .getByRole('cell', { name: 'Kråkvik' })
        .element()
        .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    document.getSelection()!.selectAllChildren(screen.getByRole('cell', { name: 'Kråkvik' }).element());
    press();
    expect(onRowPress).not.toHaveBeenCalled();
    document.getSelection()!.selectAllChildren(screen.getByText('Read this first').element());
    press();
    expect(onRowPress).toHaveBeenCalledOnce();
    document.getSelection()!.removeAllRanges();
  });

  test('the keyboard sorts, opens rows and reaches what is in them, in the order that people see', async () => {
    const onRowPress = vi.fn();
    const screen = await renderIn(design, table({ onRowPress, rows: fleet.slice(0, 1) }));
    const focused = async (): Promise<string | null> => {
      await pressTab();
      return document.activeElement!.textContent;
    };
    expect(await focused()).toBe('Ship');
    await userEvent.keyboard('{Enter}');
    await expect.element(screen.getByRole('columnheader', { name: 'Ship' })).toHaveAttribute('aria-sort', 'ascending');
    // The focus stays, so that people can turn it around.
    await userEvent.keyboard(' ');
    await expect.element(screen.getByRole('columnheader', { name: 'Ship' })).toHaveAttribute('aria-sort', 'descending');
    expect(await focused()).toBe('Seats');
    expect(await focused()).toBe('Zilvermeeuw');
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onRowPress).toHaveBeenCalledTimes(2);
    expect(await focused()).toBe('Call Zilvermeeuw');
    await userEvent.keyboard('{Enter}');
    expect(onRowPress).toHaveBeenCalledTimes(2);
  });

  test('a row is only a link when it has an address, and `onRowPress` can stop the link', async () => {
    const onRowPress = vi.fn((_: Ship, event: React.MouseEvent) => event.preventDefault());
    const before = location.hash;
    const screen = await renderIn(
      design,
      table({
        rowHref: ({ name }) => (name === 'Tij' ? undefined : `#${name}`),
        onRowPress,
        selected: 'Meridiaan',
        stickyHeader: false,
      }),
    );
    await screen.getByRole('cell', { name: 'Kråkvik' }).click();
    expect(onRowPress).toHaveBeenCalledOnce();
    expect(location.hash).toBe(before);
    await expect
      .element(screen.getByRole('link', { name: 'Meridiaan', exact: true }))
      .toHaveAttribute('aria-current', 'true');
    // The one without an address can still be pressed.
    await expect.element(screen.getByRole('button', { name: 'Tij', exact: true })).toBeVisible();
    await screen.unmount();
    // Without a press the row itself says that it is the open one.
    const plain = await renderIn(design, table({ selected: 'Tij', rowHref: () => undefined }));
    expect(slots('table-link')).toHaveLength(0);
    await expect.element(plain.getByRole('row', { name: /^Tij/ })).toHaveAttribute('aria-current', 'true');
    expect(slots('table-row').map((row) => 'pressable' in row.dataset)).toEqual([false, false, false]);
  });

  test('a column that has no room stays away on a phone too', async () => {
    const screen = await renderIn(design, table({}, 280));
    expect(screen.getByText('Kråkvik').elements()[0]!.getBoundingClientRect().height).toBe(0);
    // It is not a line without a value either.
    expect(slots('table-cell').filter((cell) => cell.dataset['hideBelow'] && cell.offsetHeight > 0)).toEqual([]);
  });

  test.each([240, 280, 320])('long words stay whole or break inside at %d px', async (width) => {
    const word = 'Fahrgastinformationsanlagensteuerung';
    const german: readonly TableColumn<Ship>[] = [
      { id: 'name', header: `${word}sname`, cell: () => `${word} Veldhaven`, sortBy: ({ name }) => name },
      { id: 'port', header: 'Bemerkungen', cell: () => word },
      { id: 'seats', header: word, cell: () => <FormattedNumber value={1_234_567} />, align: 'end', footer: () => 9 },
      { id: 'status', header: 'Status', cell: () => <StatusIcon status="late">{word}</StatusIcon>, aside: true },
    ];
    await renderIn(design, table({ columns: german, onRowPress: vi.fn() }, width));
    const edge = slot('table').getBoundingClientRect();
    expect(slot('table').scrollWidth).toBeLessThanOrEqual(width + 1);
    for (const part of [
      ...slots('table-cell'),
      ...slots('table-link'),
      ...slots('table-sort'),
      ...slots('status-icon'),
    ]) {
      const { left, right } = part.getBoundingClientRect();
      expect([Math.floor(left) >= Math.floor(edge.left), Math.ceil(right) <= Math.ceil(edge.right)]).toEqual([
        true,
        true,
      ]);
    }
    // The status leaves room for the name.
    const name = slots('table-cell').find((cell) => cell.matches('[data-row-header]'));
    // And it needs no name of its column, as the values below it do.
    const status = slots('table-cell').find((cell) => cell.matches('[data-aside]'));
    expect(getComputedStyle(status!, '::before').content).toBe('none');
    expect(name!.getBoundingClientRect().width).toBeGreaterThan(width * 0.35);
  });

  test('a value of several parts stays together at the end of its line on a phone', async () => {
    const parts: readonly TableColumn<Ship>[] = [
      columns[0]!,
      { id: 'port', header: 'Port', cell: ({ port }) => [<b key="port">{port}</b>, <i key="berth">Berth 4</i>] },
    ];
    await renderIn(design, table({ columns: parts, rows: fleet.slice(0, 1) }, 320));
    const [port, berth] = ['b', 'i'].map((name) => document.querySelector(`td ${name}`)!.getBoundingClientRect());
    const cell = document.querySelector('td')!.getBoundingClientRect();
    expect(berth!.left - port!.right).toBeLessThan(30);
    expect(port!.left - cell.left).toBeGreaterThan(80);
    expect(cell.right - berth!.right).toBeLessThan(30);
  });

  test('columns that have no room scroll in the table, and not the page', async () => {
    const many: readonly TableColumn<Ship>[] = Array.from({ length: 9 }, (_, index) => ({
      id: `${index}`,
      header: `Fahrplanabweichung ${index}`,
      cell: ({ name }) => name,
    }));
    const inCard = (width: number, props: Partial<React.ComponentProps<typeof Table<Ship>>>): React.ReactElement => (
      // As in a page with a bar that stays: the head may not move down over the first rows.
      <div style={{ width, '--ui-sticky-offset': '50px' } as React.CSSProperties}>
        <Card title="Fleet" padding="none">
          <Table label="Fleet" columns={many} rows={fleet} getRowId={idOf} {...props} />
        </Card>
      </div>
    );
    const screen = await renderAgainIn(design, inCard(600, {}));
    const check = async (): Promise<void> => {
      await settleSize();
      const box = slot('table');
      expect(box.scrollWidth).toBeGreaterThan(box.clientWidth + 1);
      expect(slot('card').scrollWidth).toBeLessThanOrEqual(slot('card').clientWidth + 1);
      const head = slots('table-head-cell')[0]!.getBoundingClientRect();
      expect(head.bottom).toBeLessThanOrEqual(slots('table-row')[0]!.getBoundingClientRect().top + 1);
      // Nothing in it takes the focus, so the keyboard stops at the table to scroll it.
      await expect.element(screen.getByRole('region', { name: 'Fleet' })).toHaveAttribute('tabindex', '0');
      box.focus();
      await userEvent.keyboard('{End}{ArrowRight}');
      await expect.poll(() => box.scrollLeft).toBeGreaterThan(0);
    };
    await check();
    await screen.rerender(inCard(320, { narrow: 'table' }));
    await check();
    // With room again it is a table as any other.
    await screen.rerender(inCard(320, {}));
    await settleSize();
    expect('wide' in slot('table').dataset).toBe(false);
    expect(slot('table').hasAttribute('tabindex')).toBe(false);
  });

  test('from right to left, the name stands right and numbers left', async () => {
    const screen = await renderAgainIn(design, table({ onSortChange: vi.fn() }), { direction: 'rtl' });
    const box = (element: Element): DOMRect => element.getBoundingClientRect();
    const [name, seats] = slots('table-cell');
    expect(box(name!).left).toBeGreaterThan(box(seats!).left);
    const number = box(seats!.querySelector('[data-slot="formatted-number"]')!);
    expect(number.left - box(seats!).left).toBeLessThan(box(seats!).right - number.right + 1);
    // The glyph of an order stands on the inner side, so the word stands above the numbers.
    const sort = slots('table-sort')[1]!;
    expect(box(sort.querySelector('[data-slot="table-sort-icon"]')!).left).toBeGreaterThan(box(sort).left + 5);
    const status = { id: 'status', header: 'Status', cell: () => 'Late', aside: true };
    await screen.rerender(table({ columns: [columns[0]!, columns[1]!, status], rows: fleet.slice(0, 1) }, 320));
    const [first, value, aside] = slots('table-cell');
    expect(box(aside!).right).toBeLessThanOrEqual(box(first!).left + 1);
    expect(box(aside!).top).toBeLessThan(box(first!).bottom);
    const amount = box(value!.querySelector('[data-slot="formatted-number"]')!);
    expect(amount.left - box(value!).left).toBeLessThan(40);
  });

  test('gives on what an app adds, and the ref', async () => {
    const ref = React.createRef<HTMLDivElement>();
    const refFunction = vi.fn();
    const screen = await renderAgainIn(
      design,
      <>
        <p id="hint">Times are local.</p>
        {table({ ref, id: 'fleet', className: 'mine', 'aria-describedby': 'hint', style: { opacity: 0.9 } })}
      </>,
    );
    expect(ref.current).toBe(slot('table'));
    expect(slot('table').matches('#fleet.mine:not([aria-describedby])')).toBe(true);
    expect(slot('table').style.opacity).toBe('0.9');
    // On the box nobody would hear it.
    await expect.element(screen.getByRole('table')).toHaveAttribute('aria-describedby', 'hint');
    await screen.rerender(table({ ref: refFunction }));
    expect(refFunction).toHaveBeenCalledWith(slot('table'));
  });

  test('its other props arrive', async () => {
    const own: readonly TableColumn<Ship>[] = [
      { id: 'port', header: 'Port', cell: ({ port }) => port, width: 'fit' },
      { id: 'name', header: 'Ship', cell: ({ name }) => name, rowHeader: true, width: 'fill' },
      { id: 'seats', header: 'Seats', cell: ({ seats }) => seats, sortBy: ({ seats }) => seats, align: 'end' },
    ];
    const screen = await renderAgainIn(
      design,
      table({
        columns: own,
        defaultSort: { column: 'seats', direction: 'descending' },
        stickyHeader: false,
        rowHeight: 'xl',
      }),
    );
    expect(names()).toEqual(['Meridiaan', 'Zilvermeeuw', 'Tij']);
    await expect.element(screen.getByRole('rowheader', { name: 'Tij' })).toBeVisible();
    const [head] = slots('table-head-cell');
    expect(getComputedStyle(head!).position).toBe('static');
    const row = (): number => slots('table-row')[0]!.getBoundingClientRect().height;
    const tall = row();
    const [port, name] = slots('table-cell').map((cell) => cell.getBoundingClientRect().width);
    expect(name!).toBeGreaterThan(port! * 2);
    await screen.rerender(table({ columns: own, rowHeight: 'xs' }));
    if (packagedDesigns.includes(design)) expect(row()).toBeLessThan(tall);
    await screen.rerender(
      table({ rows: [], empty: <EmptyState title="No ships here" actions={<Button>Show all</Button>} /> }, 320),
    );
    await expect.element(screen.getByRole('button', { name: 'Show all' })).toBeVisible();
    const [empty, box] = [slot('table-empty'), slot('table')].map((part) => part.getBoundingClientRect());
    expect(empty!.width).toBeCloseTo(box!.width, 0);
  });

  test('sorts by date and by the rules of a language, and follows its parent', async () => {
    const own: readonly TableColumn<Ship>[] = [
      { id: 'name', header: 'Ship', cell: ({ name }) => name, sortBy: ({ name }) => name },
      {
        id: 'due',
        header: 'Service',
        cell: () => '',
        // One date that is none.
        sortBy: ({ seats }) => new Date(seats === null ? Number.NaN : Date.UTC(2026, 0, 1) - seats),
      },
    ];
    const ships = ['Zee', 'Ängel', 'Tij 10', 'Tij 9'].map((name, seats) => ({ name, seats: seats || null, port: '' }));
    const list = (sort: TableSort | null): React.ReactElement => table({ columns: own, rows: ships, sort });
    const screen = await renderAgainIn(design, list({ column: 'name', direction: 'ascending' }), { locale: 'sv-SE' });
    // In Swedish that letter comes last.
    expect(names()).toEqual(['Tij 9', 'Tij 10', 'Zee', 'Ängel']);
    await screen.rerender(list({ column: 'due', direction: 'ascending' }));
    expect(names()).toEqual(['Tij 9', 'Tij 10', 'Ängel', 'Zee']);
    await screen.rerender(list(null));
    expect(names()).toEqual(['Zee', 'Ängel', 'Tij 10', 'Tij 9']);
    // The columns of rows that wait have the place of the real ones, also on a phone.
    await screen.rerender(table({ rows: [], loading: true, columns: columns.slice(0, 2) }, 320));
    const [title, value] = slots('table-cell').map((cell) => cell.getBoundingClientRect());
    expect(value!.top).toBeGreaterThanOrEqual(title!.bottom - 1);
    expect(getComputedStyle(slots('table-cell')[1]!, '::before').content).toContain('Seats');
  });

  test('the keyboard goes on in the next row when the menu of a row takes it away', async () => {
    function Ships(): React.ReactElement {
      const [gone, setGone] = React.useState<string[]>([]);
      const rowMenu = ({ name }: Ship): React.ReactElement => (
        <MenuItem onClick={() => setGone([...gone, name])}>Delete</MenuItem>
      );
      return table({ rowMenu, onRowPress: () => undefined, rows: fleet.filter(({ name }) => !gone.includes(name)) });
    }
    const screen = await renderIn(design, <Ships />);
    const button = screen.getByRole('button', { name: 'Tij', exact: true }).element() as HTMLElement;
    button.focus();
    const { left, bottom } = button.getBoundingClientRect();
    button.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: left, clientY: bottom }),
    );
    await expect.poll(() => slots('menu').length).toBe(1);
    await expect.poll(() => slot('menu').contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect.poll(() => slots('menu').length).toBe(0);
    await expect.element(screen.getByRole('button', { name: 'Meridiaan', exact: true })).toHaveFocus();
  });
});

test('choosing a row draws two rows again, also with a new function and a new order each time', async () => {
  const drawn: string[] = [];
  const many = Array.from({ length: 30 }, (_, index) => ({ name: `Ship ${index}`, seats: index, port: 'Tij' }));
  const own: readonly TableColumn<Ship>[] = [
    {
      id: 'name',
      header: 'Ship',
      cell: ({ name }) => {
        drawn.push(name);
        return name;
      },
      sortBy: ({ name }) => name,
    },
  ];
  const calls: string[] = [];
  function Page(): React.ReactElement {
    const [open, setOpen] = React.useState<string | null>(null);
    return table({
      rows: many,
      columns: own,
      sort: { column: 'name', direction: 'ascending' },
      selected: open,
      onRowPress: ({ name }) => {
        calls.push(`${open} ${name}`);
        setOpen(name);
      },
    });
  }
  const screen = await renderIn(designs[0]!, <Page />);
  await screen.getByRole('button', { name: 'Ship 3', exact: true }).click();
  drawn.length = 0;
  await screen.getByRole('button', { name: 'Ship 5', exact: true }).click();
  expect(new Set(drawn)).toEqual(new Set(['Ship 3', 'Ship 5']));
  // And the function is the newest one.
  expect(calls).toEqual(['null Ship 3', 'Ship 3 Ship 5']);
});

test.runIf(navigator.userAgent.includes('Chrome'))('shows the order by a shape, not by a colour', async () => {
  await commands.emulateMedia({ forcedColors: 'active' });
  const pictures: string[] = [];
  const screen = await renderIn(packagedDesigns[0]!, table());
  /* oxlint-disable no-await-in-loop -- There is one page to take pictures of. */
  for (let round = 0; round < 3; round += 1) {
    await commands.movePointerAway();
    (document.activeElement as HTMLElement | null)?.blur();
    await settle();
    pictures.push(await page.screenshot({ element: slots('table-sort-icon')[0]!, save: false }));
    await screen.getByRole('button', { name: 'Ship' }).click();
  }
  /* oxlint-enable no-await-in-loop */
  expect(new Set(pictures).size).toBe(3);
});

test('500 rows with a meter and a status are there in time', async () => {
  const many = Array.from({ length: 500 }, (_, index) => ({ name: `Ship ${index}`, seats: index, port: 'Tij' }));
  const dense: readonly TableColumn<Ship>[] = [
    ...columns.slice(0, 3),
    { id: 'load', header: 'Load', cell: ({ seats }) => <Meter aria-label="Load" value={seats ?? 0} max={500} /> },
    { id: 'status', header: 'Status', cell: () => <StatusIcon status="ok">On time</StatusIcon> },
  ];
  // The first click of a page takes the tool of the test up to a second, which is not the time of a table.
  const small = await renderAgainIn(packagedDesigns[0]!, table({ rows: many.slice(0, 5), columns: dense }));
  await small.getByRole('button', { name: 'Ship' }).click();
  await small.unmount();
  const draw = async () => {
    const start = performance.now();
    const drawn = await renderAgainIn(packagedDesigns[0]!, table({ rows: many, columns: dense }));
    document.body.getBoundingClientRect();
    return { screen: drawn, first: performance.now() - start };
  };
  let { screen, first } = await draw();
  // A computer that others use too can be slow once. A table that is slow is slow every time.
  for (let round = 0; round < 2 && first >= 4000; round += 1) {
    // oxlint-disable-next-line no-await-in-loop -- One after the other, or they make each other slow.
    await screen.unmount();
    // oxlint-disable-next-line no-await-in-loop -- As above.
    ({ screen, first } = await draw());
  }
  const again = performance.now();
  await screen.getByRole('button', { name: 'Ship' }).click();
  document.body.getBoundingClientRect();
  const sorting = performance.now() - again;
  // oxlint-disable-next-line no-console -- For whoever makes it faster or slower.
  console.info(`500 rows: ${Math.round(first)} ms, sorted in ${Math.round(sorting)} ms`);
  expect(slots('table-row')).toHaveLength(500);
  expect(first).toBeLessThan(4000);
  // The rows only change places, and nobody waits long for that.
  expect(sorting).toBeLessThan(2000);
  // Three slow rounds end with their number, and not because the time of the test is over.
}, 60_000);
