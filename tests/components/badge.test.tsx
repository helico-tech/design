import { Badge, ControlSizeProvider } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('Badge in $id', (design) => {
  test('a tone comes with a glyph, and neutral has none', async () => {
    await renderIn(
      design,
      <>
        <Badge>Draft</Badge>
        <Badge tone="danger">Cancelled</Badge>
        <Badge tone="danger" icon={null}>
          Wrong
        </Badge>
      </>,
    );
    expect(slots('badge').map((badge) => badge.querySelectorAll('[data-slot="badge-icon"]').length)).toEqual([0, 1, 0]);
    expect(slot('badge-icon').querySelector('[data-icon="danger"]')).not.toBeNull();
  });

  test('writes a number in the language of the page, and stops at the largest', async () => {
    await renderIn(
      design,
      <>
        <Badge appearance="count">{1234}</Badge>
        <Badge appearance="count" max={99}>
          {128}
        </Badge>
      </>,
      { locale: 'de-DE' },
    );
    expect(slots('badge').map((badge) => badge.textContent)).toEqual(['1.234', '99+']);
  });

  test('says what a bare number means', async () => {
    const screen = await renderIn(design, <Badge label="35 minutes late">+35</Badge>);
    await expect.element(screen.getByText('35 minutes late')).toBeInTheDocument();
    expect(slot('badge-label').getAttribute('aria-hidden')).toBe('true');
  });

  test('takes its size from the container, and cuts long words', async () => {
    await renderIn(
      design,
      <ControlSizeProvider size="xs">
        <div style={{ width: 80 }}>
          <Badge tone="warning">Fahrplanabweichungsbenachrichtigung</Badge>
        </div>
      </ControlSizeProvider>,
    );
    expect(slot('badge').dataset['size']).toBe('sm');
    expect(slot('badge').getBoundingClientRect().width).toBeLessThanOrEqual(80);
  });

  test('0 is a number too, and a number below the largest stays as it is', async () => {
    await renderIn(
      design,
      <>
        <Badge appearance="count">{0}</Badge>
        <Badge appearance="count" max={99}>
          {99}
        </Badge>
      </>,
    );
    expect(slots('badge').map((badge) => badge.textContent)).toEqual(['0', '99']);
  });

  test('a dot and a count bring no glyph, also with a tone, and an icon of the app always shows', async () => {
    await renderIn(
      design,
      <>
        <Badge appearance="dot" tone="danger">
          Closed
        </Badge>
        <Badge appearance="count" tone="danger">
          {3}
        </Badge>
        <Badge tone="danger" icon={<svg data-testid="own" />}>
          Closed
        </Badge>
      </>,
    );
    expect(slots('badge-dot')).toHaveLength(1);
    expect(slots('badge-icon')).toHaveLength(1);
    expect(slot('badge-icon').querySelector('[data-testid="own"]')).not.toBeNull();
    expect(slot('badge-icon').getAttribute('aria-hidden')).toBe('true');
  });

  test('a count that is no number is a dash, and nothing is never "-0"', async () => {
    await renderIn(
      design,
      <>
        <Badge appearance="count">{Number.NaN}</Badge>
        <Badge appearance="count" max={99}>
          {-0}
        </Badge>
      </>,
      { locale: 'en-US' },
    );
    expect(slots('badge').map((badge) => badge.textContent)).toEqual(['–No value', '0']);
  });
});
