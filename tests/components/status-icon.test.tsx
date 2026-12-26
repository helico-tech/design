import { type Status, StatusIcon } from '@helico-tech/ui';
import { describe, expect, test } from 'vitest';
import { designs } from '../support/designs';
import { renderIn, slot, slots } from '../support/render';

const statuses: readonly Status[] = [
  'active',
  'backlog',
  'cancelled',
  'done',
  'failed',
  'late',
  'off',
  'ok',
  'review',
  'todo',
];

describe.each(designs)('StatusIcon in $id', (design) => {
  test('every status has a word of its own', async () => {
    await renderIn(
      design,
      <>
        {statuses.map((status) => (
          <StatusIcon key={status} status={status} />
        ))}
      </>,
    );
    const words = slots('status-icon').map((icon) => icon.textContent);
    expect(new Set(words).size).toBe(statuses.length);
    expect(words).not.toContain('');
  });

  test('every status has a shape of its own, so that nobody needs the colour', async () => {
    await renderIn(
      design,
      <>
        {statuses.map((status) => (
          <StatusIcon key={status} status={status} />
        ))}
      </>,
    );
    const shapes = slots('status-icon-mark').map((mark) => mark.innerHTML.replace(/data-icon="\w+"/, ''));
    // The bare design draws every icon alike.
    if (design.id !== 'plain') expect(new Set(shapes).size).toBe(statuses.length);
  });

  test('visible words take the place of the hidden one, and a tone can be another', async () => {
    await renderIn(
      design,
      <StatusIcon status="cancelled" tone="danger">
        No crossing
      </StatusIcon>,
    );
    expect(slot('status-icon').textContent).toBe('No crossing');
    expect(slot('status-icon').dataset['tone']).toBe('danger');
  });

  test('what people hear can be more than what they see', async () => {
    await renderIn(
      design,
      <>
        <StatusIcon status="late" label="35 minutes late">
          +35
        </StatusIcon>
        <StatusIcon status="late" label="Later than planned" />
      </>,
    );
    const [visible, alone] = slots('status-icon');
    expect(slot('status-icon-label').getAttribute('aria-hidden')).toBe('true');
    const words = (icon: HTMLElement | undefined): (string | null | undefined)[] =>
      [...(icon?.children ?? [])].filter((part) => part.ariaHidden !== 'true').map((part) => part.textContent);
    expect(words(visible)).toEqual(['35 minutes late']);
    expect(words(alone)).toEqual(['Later than planned']);
  });

  test('0 is a word, and an empty one is none', async () => {
    await renderIn(
      design,
      <>
        <StatusIcon status="late">{0}</StatusIcon>
        <StatusIcon status="late">{''}</StatusIcon>
      </>,
      { strings: { statusLate: 'Verspätet' } },
    );
    expect(slots('status-icon').map((icon) => icon.textContent)).toEqual(['0', 'Verspätet']);
  });

  test('its words stand on the line of the words beside it', async () => {
    await renderIn(
      design,
      <p>
        <span id="beside">Tij</span> <StatusIcon status="ok">On time</StatusIcon>
      </p>,
    );
    const bottom = (element: Element): number => element.getBoundingClientRect().bottom;
    // The size of the letters can be another one.
    expect(Math.abs(bottom(document.querySelector('#beside')!) - bottom(slot('status-icon-label')))).toBeLessThan(3);
  });
});
