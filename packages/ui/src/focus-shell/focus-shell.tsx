'use client';

import * as React from 'react';

export interface FocusShellProps extends Omit<React.ComponentProps<'main'>, 'title'> {
  /** What people do here, as the heading of the page. */
  title: string;
  description?: React.ReactNode;
  /** The name or the mark of the app. */
  brand?: React.ReactNode;
  /** The task, usually one `Form`. */
  children: React.ReactNode;
  /** Small print under the task: links to terms, language, help. */
  legal?: React.ReactNode;
}

/** A page with one task in the middle and nothing else, such as signing in. For everything else use `AppShell`. */
export function FocusShell({
  title,
  description,
  brand,
  children,
  legal,
  ...props
}: FocusShellProps): React.ReactElement {
  const titleId = React.useId();
  return (
    <main aria-labelledby={titleId} {...props} data-slot="focus-shell">
      <div data-slot="focus-shell-panel">
        <div data-slot="focus-shell-header">
          {brand ? <div data-slot="focus-shell-brand">{brand}</div> : null}
          <h1 id={titleId} data-slot="focus-shell-title">
            {title}
          </h1>
          {description ? <div data-slot="focus-shell-description">{description}</div> : null}
        </div>
        <div data-slot="focus-shell-body">{children}</div>
      </div>
      {legal ? <div data-slot="focus-shell-legal">{legal}</div> : null}
    </main>
  );
}
