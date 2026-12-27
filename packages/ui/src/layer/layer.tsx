import type * as React from 'react';
import type { layerSpec } from './layer.spec';

/**
 * What floats above the page. A `list` is for choosing: a menu, the options of a select. A `panel` has anything in it. A
 * `modal` stands in the middle and keeps people away from the page until they are done. A `drawer` does that from an edge
 * of the window. A `note` tells something and goes away. The `backdrop` is what lies over the page behind them.
 */
export type LayerKind = (typeof layerSpec.axes.layer)[number];

/** For the element of a component that floats, so that a design draws the ground of all layers once. */
export const layerProps = (kind: LayerKind): { 'data-layer': LayerKind } => ({ 'data-layer': kind });

/**
 * The ground of all that floats, and here the arrow from a panel to what it belongs to. Always there, because a design decides whether it shows. `Arrow` is the part
 * of Base UI that knows the place.
 */
export function LayerArrow({ Arrow }: { Arrow: React.ElementType }): React.ReactElement {
  return (
    <Arrow data-slot="layer-arrow">
      <svg viewBox="0 0 20 10" width="20" height="10" aria-hidden="true">
        {/* Open at the bottom, so that its line joins the edge of the panel. */}
        <path d="M0 10h1.5c1.6 0 2.6-.7 3.6-1.8L8.7 4c.8-.9 1.8-.9 2.6 0l3.6 4.2c1 1.1 2 1.8 3.6 1.8H20" />
      </svg>
    </Arrow>
  );
}
