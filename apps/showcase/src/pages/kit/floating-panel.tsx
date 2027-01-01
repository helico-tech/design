import { Button, FloatingPanel, Text, type FloatingPanelProps } from '@helico-tech/ui';
import * as React from 'react';
import { Panel } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

function Example({
  size,
  anchor,
  defaultOpen,
}: Pick<FloatingPanelProps, 'size' | 'anchor' | 'defaultOpen'>): React.ReactElement {
  const anchorRef = React.useRef<HTMLDivElement>(null);
  return (
    <>
      <Panel title="The timetable stays available">
        <Text ref={anchorRef}>Crossings for today</Text>
        <FloatingPanel
          title="Passenger count"
          trigger={<Button>Count</Button>}
          resizable
          minimizable
          size={size}
          anchor={anchor}
          anchorRef={anchorRef}
          defaultOpen={defaultOpen}
          ref={(node) => {
            if (defaultOpen && anchor === 'selection') {
              node?.setAttribute('data-dragging', '');
              node?.querySelector('[data-slot="floating-panel-move"]')?.setAttribute('data-look', 'focus');
            }
          }}
        >
          <Text>512 of 640 people</Text>
        </FloatingPanel>
      </Panel>
    </>
  );
}

export default function FloatingPanelKit(): React.ReactElement {
  return (
    <>
      <Example />
      <Scene id="floating-panel/window" height={320} />
      <Scene id="floating-panel/element" height={320} width={390} />
      <Scene id="floating-panel/selection" height={320} />
      <Scene id="floating-panel/minimized" height={320} width={390} />
    </>
  );
}

export const scenes = {
  window: () => <Example defaultOpen />,
  element: () => <Example defaultOpen anchor="element" size="sm" />,
  selection: () => <Example defaultOpen anchor="selection" size="lg" />,
  minimized: () => (
    <PressOnce name="Minimize panel">
      <Example defaultOpen size="sm" />
    </PressOnce>
  ),
};
