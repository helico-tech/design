'use client';

import { useDesign } from '../design/provider';
import type { IconName } from './icon-names';

export interface IconProps {
  name: IconName;
}

/** Draws an icon from the active design. Decoration only: the control around it carries the name. */
export function Icon({ name }: IconProps): React.ReactElement {
  const { design } = useDesign();
  return (
    <span data-slot="icon" data-icon={name} aria-hidden="true">
      {design.icons[name]}
    </span>
  );
}
