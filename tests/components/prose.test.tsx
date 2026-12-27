import { Button, Card, Item, ItemGroup, Prose, Text } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot } from '../support/render';

/** What a design can change of an element, as one text. */
const looksOf = (root: Element): string[] =>
  [root, ...root.querySelectorAll('*')].map((element) => {
    const { color, font, margin, padding, border, background, listStyle, textDecoration } = getComputedStyle(element);
    return [element.tagName, color, font, margin, padding, border, background, listStyle, textDecoration].join(' | ');
  });

const card = (
  <Card>
    <ItemGroup title="Ships">
      <Item title="Meridiaan" description="Built in 2014" />
    </ItemGroup>
    <Text>Seven people</Text>
    <p>A plain line of the app, in a component.</p>
    <Button>Book</Button>
  </Card>
);

describe.each(designs)('Prose in $id', (design) => {
  test('leaves a component in it as it is outside', async () => {
    const outside = await renderIn(design, <div style={{ inlineSize: 400 }}>{card}</div>);
    const wanted = looksOf(slot('card'));
    await outside.unmount();
    await renderIn(
      design,
      <div style={{ inlineSize: 400 }}>
        <Prose measure="none">
          <h2>Before</h2>
          {card}
        </Prose>
      </div>,
    );
    expect(looksOf(slot('card'))).toEqual(wanted);
  });

  test('lets a wide table and long code scroll by themselves', async () => {
    const cells = Array.from({ length: 30 }, () => '<td>Veldhaven</td>').join('');
    const html = `<table><tbody><tr>${cells}</tr></tbody></table><pre><code>${'tide '.repeat(100)}</code></pre>`;
    await renderIn(
      design,
      <div style={{ inlineSize: 300 }}>
        <Prose dangerouslySetInnerHTML={{ __html: html }} />
      </div>,
    );
    const prose = slot('prose');
    expect(prose.getBoundingClientRect().width).toBeLessThanOrEqual(300);
    expect(prose.scrollWidth).toBeLessThanOrEqual(301);
    for (const name of ['table', 'pre']) {
      const wide = prose.querySelector(name)!;
      expect(wide.scrollWidth, name).toBeGreaterThan(wide.clientWidth);
    }
  });
});
