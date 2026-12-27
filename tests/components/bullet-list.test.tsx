import { BulletList } from '@helico-tech/ui';
import { describe, expect, test, vi } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

describe.each(designs)('BulletList in $id', (design) => {
  test('is a list, and counts from where it is told', async () => {
    const screen = await renderIn(
      design,
      <BulletList marker="number" start={9} items={['Look', <BulletList key="" items={['At the wind']} />]} />,
    );
    expect(screen.getByRole('list').elements()).toHaveLength(2);
    expect(slots('bullet-list')[0]!.tagName).toBe('OL');
    const texts = slots('bullet-list-content').slice(0, 2);
    expect(texts[0]!.getBoundingClientRect().left).toBe(texts[1]!.getBoundingClientRect().left);
    expect(slots('bullet-list-marker').map((marker) => marker.textContent)).toEqual(['9.', '10.', '']);
  });

  test('hides its marks from a screen reader but not its numbers, and takes attributes', async () => {
    const ref = vi.fn();
    const screen = await renderIn(
      design,
      <>
        <BulletList ref={ref} id="included" aria-label="Included" className="mine" marker="check" items={['A car']} />
        <BulletList aria-label="Steps" marker="number" items={['Look']} />
      </>,
    );
    const list = screen.getByRole('list', { name: 'Included' }).element() as HTMLElement;
    expect(ref).toHaveBeenCalledWith(list);
    expect([list.tagName, list.id, list.className, list.dataset['marker']]).toEqual([
      'UL',
      'included',
      'mine',
      'check',
    ]);
    const [check, number] = slots('bullet-list-marker');
    expect(check!.getAttribute('aria-hidden')).toBe('true');
    expect(check!.querySelector('svg')).not.toBeNull();
    expect(number!.hasAttribute('aria-hidden')).toBe(false);
  });

  test('writes numbers as the language does, and stays inside a phone', async () => {
    await renderIn(
      design,
      <div style={{ inlineSize: 200 }}>
        <BulletList marker="number" start={99} items={['أولا', 'Betriebsgenehmigungsverfahrensordnung']} />
      </div>,
      { direction: 'rtl', locale: 'ar-EG' },
    );
    expect(slots('bullet-list-marker').map((marker) => marker.textContent)).toEqual(['٩٩.', '١٠٠.']);
    const [marker, content] = [slots('bullet-list-marker')[1]!, slots('bullet-list-content')[1]!];
    expect(marker.getBoundingClientRect().left).toBeGreaterThanOrEqual(content.getBoundingClientRect().right - 1);
    expect(slot('bullet-list').scrollWidth).toBeLessThanOrEqual(slot('bullet-list').clientWidth + 1);
  });

  test('is a list for Safari too, which forgets it without the marks of a browser', async () => {
    await renderIn(design, <BulletList items={['A car']} />);
    expect(slot('bullet-list').getAttribute('role')).toBe('list');
  });
});
