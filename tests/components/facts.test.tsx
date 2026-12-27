import {
  Accordion,
  Button,
  Card,
  Collapsible,
  DescriptionList,
  type DesignProviderProps,
  DesignProvider,
  FormattedNumber,
  Heading,
  Link,
  RelativeTime,
  ScrollArea,
  Separator,
  Stack,
  Table,
  type TableColumn,
  Text,
} from '@helico-tech/ui';
import axe from 'axe-core';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, test } from 'vitest';
import { commands, page as browser } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { plain } from '../support/plain-design';
import { renderIn, settle, settleSize, slot } from '../support/render';
import { takeConsoleMessages } from '../support/setup';

/** Tables, facts, frames and folds together, as a page has them. The tests of one component are in its own file. */

interface Ship {
  name: string;
  port: string;
  seats: number;
  report: number | null;
}
const now = Date.parse('2026-12-26T16:40:00+01:00');
const fleet: readonly Ship[] = [
  { name: 'Zilvermeeuw', port: 'Kråkvik', seats: 450, report: now - 180_000 },
  { name: 'Donaudampfschifffahrtsgesellschaftskapitän', port: 'Oosterbaai', seats: 1280, report: null },
  { name: 'Tij', port: 'Veldhaven', seats: 120, report: now - 90_000_000 },
];
const columns: readonly TableColumn<Ship>[] = [
  { id: 'name', header: 'Schiff', cell: ({ name }) => name, sortBy: ({ name }) => name },
  { id: 'port', header: 'Heimathafen', cell: ({ port }) => port, hideBelow: 'md' },
  {
    id: 'seats',
    header: 'Sitzplatzkapazität',
    cell: ({ seats }) => <FormattedNumber value={seats} />,
    sortBy: ({ seats }) => seats,
    align: 'end',
    footer: (rows) => <FormattedNumber value={rows.reduce((sum, { seats }) => sum + seats, 0)} />,
  },
  { id: 'report', header: 'Letzte Meldung', cell: ({ report }) => <RelativeTime date={report} now={now} /> },
  { id: 'call', header: 'Anruf', headerHidden: true, cell: () => <Button size="sm">Anrufen</Button> },
];

const facts = (
  <Stack>
    <Heading id="fleet" anchor>
      Fahrplanabweichungsbenachrichtigungen
    </Heading>
    <Table
      label="Flotte"
      columns={columns}
      rows={fleet}
      getRowId={({ name }) => name}
      rowHref={({ name }) => `#${name}`}
      selected="Tij"
      defaultSort={{ column: 'seats', direction: 'descending' }}
      rowStatus={({ report }) => (report === null ? { tone: 'danger', struck: 'Außer Betrieb' } : undefined)}
    />
    <Table label="Leer" columns={columns} rows={[]} getRowId={({ name }) => name} />
    <Table label="Lädt" columns={columns} rows={[]} getRowId={({ name }) => name} loading />
    <Card
      title="Zilvermeeuw"
      description="Im Dienst"
      href="#ship"
      selected
      actions={<Button size="sm">Anrufen</Button>}
      footer={<Link href="#log">Logbuch</Link>}
    >
      <DescriptionList
        items={[
          { label: 'Kapitän', value: 'Sofie Lindqvist-Børgesen' },
          { label: 'Abfahrt', value: '17:40', struck: 'Nicht mehr gültig', tone: 'warning' },
          { label: 'Hinweis' },
          { label: 'Liegeplatz', value: 4, action: <Button size="sm">Ändern</Button> },
        ]}
      />
    </Card>
    <Separator label="oder" />
    <Collapsible title="Ladung" meta="80%" level={3} defaultOpen actions={<Button size="sm">Hinzufügen</Button>}>
      <Text>
        512 von 640 Personen. Mehr auf der{' '}
        <Link href="#map" external>
          Wetterkarte
        </Link>
        .
      </Text>
    </Collapsible>
    <Accordion
      items={[
        { value: 'late', title: 'Was ist, wenn ich zu spät komme?', content: 'Nehmen Sie die nächste Fähre.' },
        { value: 'dog', title: 'Darf mein Hund mit?', meta: 'Ja', content: 'Auf Deck 5.' },
        { value: 'bus', title: 'Gibt es einen Bus?', content: 'Heute nicht.', disabled: true },
      ]}
      defaultValue={['dog']}
    />
    <div style={{ height: 80 }}>
      <ScrollArea label="Logbuch">
        <Text>{'Der Zug aus dem Süden ist verspätet. '.repeat(30)}</Text>
      </ScrollArea>
    </div>
  </Stack>
);

const settings: [name: string, props: Omit<DesignProviderProps, 'children' | 'design'>][] = [
  ['light', { scheme: 'light' }],
  ['dark, right to left and relaxed', { scheme: 'dark', direction: 'rtl', density: 'relaxed' }],
];

describe.each(designs)('facts in $id', (design) => {
  describe.each([320, 1000])('%d wide', (width) => {
    test.each(settings)('have no accessibility problems that a machine can find, %s', async (_, props) => {
      await renderIn(design, <div style={{ width }}>{facts}</div>, { locale: 'de-DE', ...props });
      await settleSize();
      const rules: axe.RuleObject =
        design === plain ? { 'color-contrast': { enabled: false }, 'target-size': { enabled: false } } : {};
      const { violations } = await axe.run(document.body, {
        runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'],
        rules,
      });
      expect(violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`))).toEqual([]);
    });
  });

  test.each(['ltr', 'rtl'] as const)('nothing goes over the edge of the smallest phone, %s', async (direction) => {
    const screen = await renderIn(
      design,
      <div data-testid="page" style={{ width: 320 }}>
        {facts}
      </div>,
      { locale: 'de-DE', direction },
    );
    await settleSize();
    const page = screen.getByTestId('page').element();
    const edge = page.getBoundingClientRect();
    const over = [...page.querySelectorAll('[data-slot]')]
      // What scrolls is as long as it wants, and words for screen readers are nowhere.
      .filter((part) => !part.closest('[data-slot="scroll-area"], [data-visually-hidden]'))
      .filter((part) => {
        const { left, right, width } = part.getBoundingClientRect();
        return width > 1 && (left < edge.left - 1 || right > edge.right + 1);
      })
      .map((part) => `${(part as HTMLElement).dataset['slot']} ${part.textContent.slice(0, 30)}`);
    expect(over).toEqual([]);
    for (const label of page.querySelectorAll('[data-slot="button-label"]')) {
      expect(label.scrollWidth, `"${label.textContent}" is cut`).toBeLessThanOrEqual(label.clientWidth + 1);
    }
  });
});

const added: HTMLElement[] = [];
afterEach(() => {
  for (const element of added.splice(0)) element.remove();
});

/** Every part that people see, with its place. The bars only come when the browser has measured. */
const placesIn = (container: Element): string[] => {
  const { left, top } = container.getBoundingClientRect();
  return [...container.querySelectorAll<HTMLElement>('[data-slot]')]
    .filter((part) => !/^scroll-area-(?:bar|thumb)$/.test(part.dataset['slot']!) && !part.closest('[hidden]'))
    .map((part) => {
      const box = part.getBoundingClientRect();
      const place = [box.left - left, box.top - top, box.width, box.height].map(Math.round);
      return `${part.dataset['slot']} ${place.join(' ')}`;
    });
};

test.each(designs)('the HTML of a server is right before React starts, without its styles, in $id', async (design) => {
  const inPage = (
    <DesignProvider design={design} locale="de-DE" timeZone="Europe/Amsterdam">
      <div className="page">{facts}</div>
    </DesignProvider>
  );
  const sheet = new CSSStyleSheet();
  // The sizes are of this test. In `style` the content policy that this imitates would block them.
  sheet.replaceSync('.page { width: 600px } .page > * > :last-child { height: 80px !important }');
  document.adoptedStyleSheets.push(sheet);
  try {
    const screen = await renderIn(design, <div className="page">{facts}</div>, {
      locale: 'de-DE',
      timeZone: 'Europe/Amsterdam',
    });
    await settleSize();
    const wanted = placesIn(screen.container);
    await screen.unmount();

    const container = document.createElement('div');
    document.body.prepend(container);
    added.push(container);
    container.innerHTML = renderToString(inPage);
    // Only Base UI writes a style, and `structure.css` says the same.
    const own = [...container.querySelectorAll<HTMLElement>('[style]')]
      .map((element) => element.dataset['slot'] ?? '')
      .filter((name) => !/^(?:scroll-area|collapsible|$)/.test(name));
    expect(own).toEqual([]);
    for (const element of container.querySelectorAll('[style]')) element.removeAttribute('style');
    expect(placesIn(container)).toEqual(wanted);

    const root = hydrateRoot(container, inPage);
    await settle();
    await settleSize();
    expect(placesIn(container)).toEqual(wanted);
    expect(slot('scroll-area-viewport').tabIndex).toBe(0);
    if ('onbeforematch' in window) {
      // From now on the browser finds the words in what is closed.
      const closed = [...container.querySelectorAll('[data-slot="collapsible-panel"][hidden]')];
      expect(closed.map((panel) => panel.getAttribute('hidden'))).toEqual(['until-found', 'until-found']);
    }
    for (const message of takeConsoleMessages()) expect(message).toContain('hydrated');
    root.unmount();
  } finally {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet);
  }
});

/** These ask for a look. That a chosen row and card show is a test of every kit page, in `e2e/kit-contract.spec.ts`. */
describe.runIf(navigator.userAgent.includes('Chrome')).each(packagedDesigns)('with forced colours in $id', (design) => {
  test.each([
    ['a line', 'separator', <Separator key="" />],
    ['how far it scrolled', 'scroll-area-thumb', <ScrollArea key="">{'Late. '.repeat(400)}</ScrollArea>],
  ])('the design shows %s', async (_, part, element) => {
    await commands.emulateMedia({ forcedColors: 'active' });
    const screen = await renderIn(
      design,
      <div data-testid="place" style={{ width: 200, height: 100, padding: 8 }}>
        {element}
      </div>,
    );
    await settleSize();
    // Some designs show the bar only while people scroll or have the pointer on it.
    await screen.getByTestId('place').hover();
    await settle();
    const picture = (): Promise<string> => browser.screenshot({ element: screen.getByTestId('place'), save: false });
    const withIt = await picture();
    slot(part).style.visibility = 'hidden';
    expect(await picture(), 'the same picture without it').not.toBe(withIt);
  });
});
