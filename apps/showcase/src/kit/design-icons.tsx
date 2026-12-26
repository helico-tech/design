import { type IconName, iconNames } from '@helico-tech/ui';
import type * as React from 'react';
import { useShowcase } from '../settings';

/** Every glyph that components of this design draw by themselves, in the element that they draw it in. */
export function DesignIcons({ large = false }: { large?: boolean }): React.ReactElement {
  const { settings, designs } = useShowcase();
  const icons = designs.find(({ id }) => id === settings.design)?.definition.icons;
  return (
    <ul className="kit-icons" data-large={large ? '' : undefined}>
      {iconNames.map((name: IconName) => (
        <li key={name}>
          <span data-slot="icon" data-icon={name} aria-hidden="true">
            {icons?.[name]}
          </span>
          {name}
        </li>
      ))}
    </ul>
  );
}
