'use client';

import * as React from 'react';

/** Sizes map to `--ui-control-*`. The pixel height belongs to the design. */
export type ControlSize = 'lg' | 'md' | 'sm' | 'xs';

const ControlSizeContext = React.createContext<ControlSize>('md');

export interface ControlSizeProviderProps {
  size: ControlSize;
  children: React.ReactNode;
}

/** Sets the default size of every control inside: small in a grid cell or a graph node, regular on a page. */
export function ControlSizeProvider({ size, children }: ControlSizeProviderProps): React.ReactElement {
  return <ControlSizeContext value={size}>{children}</ControlSizeContext>;
}

/** An explicit `size` prop wins, then the container, then `md`. */
export function useControlSize(size?: ControlSize): ControlSize {
  const inherited = React.useContext(ControlSizeContext);
  return size ?? inherited;
}
