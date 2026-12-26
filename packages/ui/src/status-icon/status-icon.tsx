'use client';

import type * as React from 'react';
import { type ChoiceSize, useChoiceSize } from '../core/control-size';
import { type Status, statusSigns, type Tone } from '../core/status';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';

export interface StatusIconProps extends React.ComponentProps<'span'> {
  /**
   * The state of a piece of work: `backlog`, `todo`, `active`, `review`, `done`, `cancelled`. Or the level of something
   * that runs: `ok`, `late`, `failed`, `off`.
   */
  status: Status;
  /** The words beside the mark, for example "35 min late". Prefer them: not everybody knows the marks. */
  children?: React.ReactNode;
  /** The words for people who hear the page, when there are none to see. Without it the status has a word of its own. */
  label?: string;
  /** For the rare case that a status is better or worse here than elsewhere, such as a ship that is cancelled. */
  tone?: Tone;
  /** Leave it out to follow the container. */
  size?: ChoiceSize;
}

/** How something is, by a shape, a colour and a word. For a number of things or a kind use `Badge`. */
export function StatusIcon({ status, children, label, tone, size, ...props }: StatusIconProps): React.ReactElement {
  const { strings } = useDesign();
  const choiceSize = useChoiceSize(size);
  const sign = statusSigns[status];
  return (
    <span {...props} data-slot="status-icon" data-status={status} data-tone={tone ?? sign.tone} data-size={choiceSize}>
      <span data-slot="status-icon-mark" aria-hidden="true">
        <Icon name={sign.icon} />
      </span>
      {children ? (
        <span data-slot="status-icon-label">{children}</span>
      ) : (
        <span data-visually-hidden="">{label ?? strings[sign.word]}</span>
      )}
    </span>
  );
}
