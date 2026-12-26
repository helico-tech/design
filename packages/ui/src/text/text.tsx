import { useRender } from '@base-ui/react/use-render';
import type * as React from 'react';
import type { textSpec } from './text.spec';

type Axes = typeof textSpec.axes;

const defaultElement = {
  body: 'p',
  caption: 'p',
  label: 'span',
  heading: 'h2',
  title: 'h1',
  code: 'code',
  reading: 'p',
} as const satisfies Record<Axes['variant'][number], string>;

export interface TextProps extends Omit<useRender.ComponentProps<'p'>, 'color'> {
  /** `reading` is the larger ramp for text that people read for minutes. The others are interface text. */
  variant?: Axes['variant'][number];
  /** Status tones need an icon or a word beside them: colour alone does not tell everybody. */
  tone?: Axes['tone'][number];
  /** One line, cut at the end. Only when the full text is available elsewhere. */
  truncate?: boolean;
}

/** All text outside controls. `render={<h3 />}` changes the element without changing the look. */
export function Text({
  variant = 'body',
  tone = 'default',
  truncate = false,
  render,
  ...props
}: TextProps): React.ReactElement {
  return useRender({
    defaultTagName: defaultElement[variant],
    render,
    props: {
      ...props,
      'data-slot': 'text',
      'data-variant': variant,
      'data-tone': tone,
      'data-truncate': truncate ? '' : undefined,
    },
  });
}
