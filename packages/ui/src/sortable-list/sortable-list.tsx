'use client';

import type * as React from 'react';
import { useDragLines } from '../core/use-drag-lines';
import { type SortableDragProps, SortableRows, type SortableListProps } from './rows';

export type { SortableListProps } from './rows';

/** A short list: drag the handle, open its Move menu, or use Alt with an arrow key. */
export function SortableList<Item>(props: SortableListProps<Item>): React.ReactElement {
  return <SortableRows {...props} Drag={NativeDrag} />;
}

function NativeDrag({ children, ...options }: SortableDragProps): React.ReactNode {
  return children(useDragLines(options));
}
