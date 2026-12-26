import type * as React from 'react';
import { FieldContext, FieldOrientationContext } from '../field/field-context';
import { SidebarContext } from '../sidebar/sidebar-context';
import { ToolbarContext, ToolbarDisplayContext } from '../toolbar/toolbar-context';
import { ControlSizeProvider } from './control-size';

/*
 * A container tells the components in it how to look and work: small in an inspector, icons in a toolbar. React carries
 * that further than the eye does: into a dialog that is opened from the container, and into another design inside it.
 */

const wideSidebar = { rail: false };

/** What the design of a container chose ends where another design starts. */
export function DesignBoundary({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <ControlSizeProvider size="md">
      <FieldOrientationContext value="vertical">
        <ToolbarDisplayContext value="icon">{children}</ToolbarDisplayContext>
      </FieldOrientationContext>
    </ControlSizeProvider>
  );
}

/** Around everything that a dialog, drawer or other layer shows for the app: it stands on its own. */
export function LayerBoundary({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <DesignBoundary>
      <FieldContext value={null}>
        <SidebarContext value={wideSidebar}>
          <ToolbarContext value={null}>{children}</ToolbarContext>
        </SidebarContext>
      </FieldContext>
    </DesignBoundary>
  );
}
