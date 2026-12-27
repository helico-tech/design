import {
  Avatar,
  AvatarGroup,
  Badge,
  Banner,
  Button,
  ControlSizeProvider,
  type DesignDefinition,
  DesignProvider,
  EmptyState,
  Meter,
  Progress,
  Skeleton,
  Spinner,
  StatusIcon,
  Tag,
  TagGroup,
} from '@helico-tech/ui';
import type * as React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { commands, page, server } from 'vitest/browser';
import { designs, packagedDesigns } from '../support/designs';
import { renderIn, settle, slot } from '../support/render';

/** What everything that says how something is must do: badges, tags, marks, meters, banners and what stands in for content. */

const nothing = (): void => undefined;
const long = 'Fahrplanabweichungsbenachrichtigungseinstellungen';
const people = Array.from({ length: 9 }, (_, place) => ({ name: `Passagier ${place}` }));

/** What an app gives to any element. The types of all of these components are wider, and take it. */
interface Given {
  ref: React.Ref<never>;
  id: string;
  className: string;
  style: React.CSSProperties;
  'aria-describedby': string;
  onPointerDown: () => void;
}
type Root = [slot: string, element: (given: Partial<Given>) => React.ReactElement];
const roots: Root[] = [
  ['badge', (given) => <Badge {...given}>Late</Badge>],
  ['tag', (given) => <Tag {...given}>Late</Tag>],
  ['tag-group', (given) => <TagGroup label="Ports" {...given} />],
  ['status-icon', (given) => <StatusIcon status="late" {...given} />],
  ['meter', (given) => <Meter aria-label="Load" value={20} {...given} />],
  ['progress', (given) => <Progress aria-label="Sending" value={20} {...given} />],
  ['spinner', (given) => <Spinner {...given} />],
  ['skeleton', (given) => <Skeleton {...given} />],
  ['avatar', (given) => <Avatar name="Ines Achterberg" {...given} />],
  ['avatar-group', (given) => <AvatarGroup label="Crew" people={people} {...given} />],
  ['banner', (given) => <Banner title="Ice" {...given} />],
  ['empty-state', (given) => <EmptyState title="No ships" {...given} />],
];

describe.each(designs)('In $id', (design) => {
  test.each(roots)('%s passes on what the app gives', async (name, element) => {
    const ref = vi.fn();
    const onPointerDown = vi.fn();
    await renderIn(
      design,
      element({
        ref: ref as React.Ref<never>,
        id: 'own',
        className: 'mine',
        style: { opacity: 0.5 },
        'aria-describedby': 'hint',
        onPointerDown,
      }),
    );
    const root = slot(name);
    expect(ref).toHaveBeenCalledWith(root);
    expect(root.id).toBe('own');
    expect(root.className).toBe('mine');
    expect(getComputedStyle(root).opacity).toBe('0.5');
    expect(root.getAttribute('aria-describedby')).toBe('hint');
    root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(onPointerDown).toHaveBeenCalledOnce();
  });

  test.each<[name: string, element: (size?: 'md') => React.ReactElement]>([
    ['badge', (size) => <Badge size={size}>Late</Badge>],
    ['tag', (size) => <Tag size={size}>Late</Tag>],
    ['status-icon', (size) => <StatusIcon status="late" size={size} />],
    ['meter', (size) => <Meter aria-label="Load" value={20} size={size} />],
    ['progress', (size) => <Progress aria-label="Sending" value={20} size={size} />],
    ['spinner', (size) => <Spinner size={size} />],
  ])('%s takes the size of its place, and its own wins', async (name, element) => {
    await renderIn(
      design,
      <ControlSizeProvider size="xs">
        <div>{element()}</div>
        <div>{element('md')}</div>
      </ControlSizeProvider>,
    );
    const sizes = [...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)].map(
      (one) => one.dataset['size'],
    );
    expect(sizes).toEqual(['sm', 'md']);
  });

  const narrow = (width: number, dir: 'ltr' | 'rtl'): React.ReactElement => (
    <div dir={dir} lang="de" style={{ width, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', rowGap: 8 }}>
      <Badge tone="warning">{long}</Badge>
      <TagGroup label="Häfen">
        <Tag onClick={nothing} onRemove={nothing} color="teal">
          {long}
        </Tag>
      </TagGroup>
      <StatusIcon status="late">{long}</StatusIcon>
      <Meter
        label="Fahrzeugdeckauslastungsgrenze"
        value={1512}
        max={2640}
        showValue="total"
        limits={{ warning: 1000 }}
        message={`${long} fast erreicht`}
      />
      <Meter aria-label="Last" value={99} />
      <Progress label="Fahrplanübertragungsfortschritt" value={1512} max={2640} showValue="total" />
      <Progress label="Fahrplanübertragungsfortschritt" value={1512} max={2640} showValue="total" shape="ring" />
      <Spinner>{long}</Spinner>
      <Skeleton lines={2} />
      <AvatarGroup label="Mannschaft" people={people} max={9} size="xl" />
      <Banner
        title={long}
        onDismiss={nothing}
        actions={
          <>
            <Button>Einstellungen ändern</Button>
            <Button>Später erinnern</Button>
          </>
        }
      >
        Drei Überfahrten sind betroffen.
      </Banner>
      <EmptyState title={long} onRetry={nothing} actions={<Button>Störungsübersicht öffnen</Button>}>
        {long}
      </EmptyState>
    </div>
  );

  // The smallest phone with the edge of a page, and a pane beside a list.
  test.each([
    [288, 'ltr'],
    [288, 'rtl'],
    [200, 'ltr'],
  ] as const)('nothing sticks out of %i pixels with German words, %s', async (width, dir) => {
    const screen = await renderIn(design, narrow(width, dir), { locale: 'de-DE' });
    // The box of an icon that turns is wider at some moments, but only its empty corners are.
    for (const animation of document.getAnimations()) animation.cancel();
    const place = screen.container.querySelector<HTMLElement>('[lang="de"]')!.getBoundingClientRect();
    const outside = [...screen.container.querySelectorAll('[lang="de"] [data-slot]')]
      // Not what nobody sees, and not the words that end in dots.
      .filter((part) => !part.closest('[data-visually-hidden]'))
      .filter((part) => {
        const box = part.getBoundingClientRect();
        return box.width > 0 && (box.left < place.left - 1 || box.right > place.right + 1);
      })
      .map((part) => part.getAttribute('data-slot'));
    expect(outside).toEqual([]);
  });

  test('is mirrored from right to left', async () => {
    await renderIn(
      design,
      <div dir="rtl" style={{ width: 400 }}>
        <Badge tone="warning">متأخر</Badge>
        <Tag onRemove={nothing} color="teal">
          الساحل
        </Tag>
        <StatusIcon status="late">متأخر</StatusIcon>
        <Meter label="الحمولة" value={30} />
        <Progress label="الإرسال" value={30} />
        <Banner title="الجليد" onDismiss={nothing} />
      </div>,
    );
    const before = (first: string, second: string): void =>
      expect(slot(first).getBoundingClientRect().left, first).toBeGreaterThanOrEqual(
        slot(second).getBoundingClientRect().right - 1,
      );
    before('badge-icon', 'badge-label');
    before('tag-mark', 'tag-label');
    before('tag-label', 'tag-remove');
    before('status-icon-mark', 'status-icon-label');
    before('meter-label', 'meter-value');
    before('progress-label', 'progress-value');
    before('banner-icon', 'banner-content');
    before('banner-content', 'banner-dismiss');
    for (const name of ['meter', 'progress']) {
      const [line, value] = ['track', 'indicator'].map((part) => slot(`${name}-${part}`).getBoundingClientRect());
      expect(value!.right, name).toBeCloseTo(line!.right, 0);
      expect(value!.width, name).toBeLessThan(line!.width / 2);
    }
  });

  test('keeps the order of English words and numbers in a page from right to left', async () => {
    await renderIn(
      design,
      <div style={{ width: 400 }}>
        <Badge>+35</Badge>
        <Badge appearance="count" max={99}>
          {120}
        </Badge>
        <Tag onRemove={nothing}>35 min late</Tag>
        <StatusIcon status="late">35 min late</StatusIcon>
        <Spinner>3 ships to go</Spinner>
        <Meter label="Speed" value={12} showValue="value" format={{ style: 'unit', unit: 'kilometer-per-hour' }} />
        <Progress label="Sending" value={12} showValue="value" format={{ style: 'unit', unit: 'megabyte' }} />
        <AvatarGroup label="Crew" people={people} />
      </div>,
      { direction: 'rtl', locale: 'en-GB' },
    );
    const parts = document.querySelectorAll(
      '[data-slot$="-label"]:is([data-slot^="badge"], [data-slot^="tag"], [data-slot^="status"], [data-slot^="spinner"]), bdi',
    );
    expect(parts).toHaveLength(8);
    for (const part of parts) {
      const words = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      const lefts: number[] = [];
      while (words.nextNode()) {
        const node = words.currentNode;
        for (let place = 0; place < (node.textContent ?? '').length; place += 1) {
          const range = document.createRange();
          range.setStart(node, place);
          range.setEnd(node, place + 1);
          lefts.push(range.getBoundingClientRect().left);
        }
      }
      expect(lefts.length, part.textContent).toBeGreaterThan(1);
      expect(lefts, part.textContent).toEqual(lefts.toSorted((one, other) => one - other));
    }
  });

  test('the HTML of a server has all the words and no style, and React takes it over as it is', async () => {
    const tree = (
      <DesignProvider design={design} locale="en-GB">
        <Badge appearance="count" max={999} label="1284 messages">
          {1284}
        </Badge>
        <TagGroup label="Ports">
          <Tag onRemove={nothing} onClick={nothing} selected>
            Sundholm
          </Tag>
        </TagGroup>
        <StatusIcon status="late" />
        <Spinner>Looking for ships</Spinner>
        <Spinner delay={60_000} />
        <Skeleton shape="circle" />
        <Skeleton shape="block">
          <Avatar name="Ines Achterberg" color="auto" />
        </Skeleton>
        <AvatarGroup label="Crew" people={people} />
        <Banner tone="danger" title="The terminal is closed" onDismiss={nothing} />
        <EmptyState kind="error" title="No ships" level={2} onRetry={nothing} />
      </DesignProvider>
    );
    const place = document.createElement('div');
    document.body.append(place);
    place.innerHTML = renderToString(tree);
    const words = place.textContent;
    for (const word of [
      '999+',
      'Sundholm',
      'Late',
      'Looking for ships',
      '6 more',
      'Problem: The terminal',
      'Try again',
    ])
      expect(words).toContain(word);
    // A strict content policy blocks a style in HTML.
    expect(place.querySelectorAll('[data-slot][style]')).toHaveLength(0);
    // A mistake here is a message in the console, and that fails the test.
    const root = hydrateRoot(place, tree);
    await settle();
    expect(place.textContent).toBe(words);
    root.unmount();
    place.remove();
  });
});

/** A picture of it on a ground of a fixed size, so that something without a size gives an empty picture and no error. */
async function picture(element: React.ReactElement, design: DesignDefinition): Promise<string> {
  const { unmount } = await renderIn(
    design,
    <div id="picture" style={{ width: 240, height: 80, padding: 8 }}>
      {element}
    </div>,
  );
  // Nothing may move while the picture is taken, and a spinner is not in one.
  const taken = await page.screenshot({ element: document.querySelector('#picture')!, save: false });
  await unmount();
  return taken;
}

/**
 * Forced colours take away every ground and every colour of a text. WebKit only says that it has them, and in Firefox the
 * rules are the same.
 */
describe.runIf(server.browser === 'chromium').each(packagedDesigns)('With forced colours in $id', (design) => {
  beforeEach(() => commands.emulateMedia({ forcedColors: 'active' }));

  test.each<[what: string, one: React.ReactElement, other: React.ReactElement]>([
    [
      'a badge that warns and one that says it went wrong',
      <Badge key="" tone="warning">
        Ice
      </Badge>,
      <Badge key="" tone="danger">
        Ice
      </Badge>,
    ],
    ['late and on time', <StatusIcon key="" status="late" />, <StatusIcon key="" status="ok" />],
    [
      'a banner that warns and one that says it went well',
      <Banner key="" tone="warning" title="Ice" />,
      <Banner key="" tone="success" title="Ice" />,
    ],
    [
      'the tone of a meter',
      <Meter key="" label="Load" value={90} showValue="none" tone="warning" />,
      <Meter key="" label="Load" value={90} showValue="none" tone="danger" />,
    ],
  ])('people can tell apart %s', async (_, one, other) => {
    expect((await picture(one, design)) === (await picture(other, design))).toBe(false);
  });

  // These ask for a look: without the CSS of a design there is nothing to see.
  test.each<[what: string, one: React.ReactElement, other: React.ReactElement]>([
    [
      'how full a meter is',
      <Meter key="" aria-label="Load" value={20} showValue="none" />,
      <Meter key="" aria-label="Load" value={80} showValue="none" />,
    ],
    [
      'how far a bar is',
      <Progress key="" aria-label="Sending" value={20} showValue="none" />,
      <Progress key="" aria-label="Sending" value={80} showValue="none" />,
    ],
    [
      'how far a ring is',
      <Progress key="" aria-label="Sending" value={20} showValue="none" shape="ring" />,
      <Progress key="" aria-label="Sending" value={80} showValue="none" shape="ring" />,
    ],
    [
      'whether a tag is on',
      <Tag key="" onClick={nothing}>
        Late
      </Tag>,
      <Tag key="" onClick={nothing} selected>
        Late
      </Tag>,
    ],
    ['whether something is still coming', <Skeleton key="" lines={2} />, <span key="" />],
    ['where an avatar ends', <Avatar key="" name=" " />, <span key="" />],
  ])('the design shows %s', async (_, one, other) => {
    expect((await picture(one, design)) === (await picture(other, design))).toBe(false);
  });
});
