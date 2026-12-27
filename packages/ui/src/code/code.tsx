'use client';

import * as React from 'react';
import { hasContent } from '../core/has-content';
import { useOverflowMarks } from '../core/overflow-marks';
import { useScrollTabStop } from '../core/use-scroll-tab-stop';
import { CopyButton } from '../copy-button/copy-button';
import { useDesign } from '../design/provider';

/** Words of a computer inside a sentence: a name, a path, a value. For keys use `Kbd`, for several lines `CodeBlock`. */
export function Code(props: React.ComponentProps<'code'>): React.ReactElement {
  // Between words of a language from right to left, the dashes of `--port` would go to its other end.
  return <code dir="ltr" {...props} data-slot="code" />;
}

export interface CodeBlockProps extends Omit<React.ComponentProps<'div'>, 'children' | 'title'> {
  /** The text itself. It is also what the button copies. */
  code: string;
  /** The same text with colours, from a tool of the app. */
  children?: React.ReactNode;
  /** A file name, or what it does. */
  title?: React.ReactNode;
  /** `false` when nobody would paste it, such as the answer of a program. */
  copyable?: boolean;
  wrap?: boolean;
}

/** Several lines of code. Always from left to right, and long lines scroll in the block and not in the page. */
export function CodeBlock({
  code,
  children,
  title,
  copyable = true,
  wrap = false,
  ...props
}: CodeBlockProps): React.ReactElement {
  const { strings } = useDesign();
  const [body, setBody] = React.useState<HTMLElement | null>(null);
  const tabStop = useScrollTabStop(body);
  useOverflowMarks(body);
  const hasTitle = hasContent(title);
  return (
    <div {...props} data-slot="code-block" data-wrap={wrap ? '' : undefined}>
      {hasTitle || copyable ? (
        <div data-slot="code-block-header">
          {hasTitle ? <span data-slot="code-block-title">{title}</span> : null}
          {copyable ? <CopyButton value={code} label={strings.copy} size="sm" /> : null}
        </div>
      ) : null}
      <pre
        ref={setBody}
        dir="ltr"
        data-slot="code-block-body"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Only when the keyboard could not scroll it.
        tabIndex={tabStop ? 0 : undefined}
      >
        <code data-slot="code-block-text">{children ?? code}</code>
      </pre>
    </div>
  );
}
