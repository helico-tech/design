import { Button, FormattedNumber, Meter, StatusIcon, Table, type TableColumn } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderAgainIn, renderIn, slot, slots } from '../support/render';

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

  test('a row that is a link keeps the keys that open a new window', async () => {
    const clicks: string[] = [];
    const listen = (event: MouseEvent): void => {
      const link = (event.target as Element).closest('a');
      if (link) clicks.push(`${link.getAttribute('href')} ${event.metaKey}`);
      event.preventDefault();
    };
    document.addEventListener('click', listen);
    const screen = await renderIn(design, table({ rowHref: ({ name }) => `#${name}` }));
    const cell = screen.getByRole('cell', { name: 'Kråkvik' }).element();
    cell.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }));
    document.removeEventListener('click', listen);
    expect(clicks).toEqual(['#Zilvermeeuw true']);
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
});

test('500 rows with a meter and a status are there in time', async () => {
  const many = Array.from({ length: 500 }, (_, index) => ({ name: `Ship ${index}`, seats: index, port: 'Tij' }));
  const dense: readonly TableColumn<Ship>[] = [
    ...columns.slice(0, 3),
    { id: 'load', header: 'Load', cell: ({ seats }) => <Meter aria-label="Load" value={seats ?? 0} max={500} /> },
    { id: 'status', header: 'Status', cell: () => <StatusIcon status="ok">On time</StatusIcon> },
  ];
  const start = performance.now();
  const screen = await renderAgainIn(designs[0]!, table({ rows: many, columns: dense }));
  document.body.getBoundingClientRect();
  const first = performance.now() - start;
  const again = performance.now();
  await screen.getByRole('button', { name: 'Ship' }).click();
  document.body.getBoundingClientRect();
  const sorting = performance.now() - again;
  // oxlint-disable-next-line no-console -- For whoever makes it faster or slower.
  console.info(`500 rows: ${Math.round(first)} ms, sorted in ${Math.round(sorting)} ms`);
  expect(slots('table-row')).toHaveLength(500);
  expect(first).toBeLessThan(5000);
});
