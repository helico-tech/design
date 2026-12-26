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
});
