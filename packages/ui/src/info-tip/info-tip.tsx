'use client';

import type * as React from 'react';
import { fill } from '../core/locale';
import { useDesign } from '../design/provider';
import { Icon } from '../icons/icon';
import { Popover, type PopoverProps } from '../popover/popover';

export interface InfoTipProps extends Omit<React.ComponentProps<'button'>, 'children' | 'type'> {
  /** What it explains, for example "Berth". The button is then called "About Berth". */
  label: string;
  /** A sentence or two. It may have a link. */
  children: React.ReactNode;
  side?: PopoverProps['side'];
}

/**
 * A small button behind a word, with one or two sentences about it. It opens with a press, because a finger cannot hover:
 * so it is no `Tooltip`. What people must know to go on stands on the page itself, in the description of the `Field`.
 */
export function InfoTip({ label, children, side = 'top', ...props }: InfoTipProps): React.ReactElement {
  const { strings } = useDesign();
  const name = fill(strings.explain, { name: label });
  return (
    <Popover
      size="sm"
      side={side}
      aria-label={name}
      trigger={
        <button type="button" {...props} aria-label={name} data-slot="info-tip">
          <Icon name="info" />
        </button>
      }
    >
      {children}
    </Popover>
  );
}
