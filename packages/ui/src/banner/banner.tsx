'use client';

import type * as React from 'react';
import { useFocusAfterRemoval } from '../core/focus';
import { hasContent } from '../core/has-content';
import { toneSigns } from '../core/status';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import type { bannerSpec } from './banner.spec';

type Axes = typeof bannerSpec.axes;

export interface BannerProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  tone?: Axes['tone'][number];
  /** One line that says it all. */
  title: React.ReactNode;
  /** What it means for them, and what they can do. */
  children?: React.ReactNode;
  /** A tone brings its own glyph. `null` leaves it out, only for `neutral`. */
  icon?: React.ReactNode;
  /** One or two `Button`s. */
  actions?: React.ReactNode;
  /** Adds a cross. Leave it out for something that people must solve first. */
  onDismiss?: () => void;
  /** `page` goes from edge to edge above everything that it is about. */
  placement?: Axes['placement'][number];
  /**
   * People hear it when it comes into the page: at once for `danger`, else when they are done. `false` for a banner that is
   * always there, such as a hint.
   */
  live?: boolean;
}

/**
 * A message that stays until it is solved, about a page or a part of it. For one field use the `error` of `Field`, for the
 * answer to a question a dialog.
 */
export function Banner({
  tone = 'info',
  title,
  children,
  icon,
  actions,
  onDismiss,
  placement = 'section',
  live = true,
  ref,
  ...props
}: BannerProps): React.ReactElement {
  const { strings } = useDesign();
  const sign = tone === 'neutral' ? undefined : toneSigns[tone];
  const glyph = icon ?? (sign ? <Icon name={sign.icon} /> : null);
  const root = useFocusAfterRemoval(ref);
  let role: 'alert' | 'status' | undefined;
  if (live) role = tone === 'danger' ? 'alert' : 'status';
  return (
    <div role={role} {...props} ref={root} data-slot="banner" data-tone={tone} data-placement={placement}>
      {glyph ? (
        <span data-slot="banner-icon" aria-hidden="true">
          {glyph}
        </span>
      ) : null}
      {/* The buttons can go below the words, and the cross stays where it is. */}
      <div data-slot="banner-body">
        <div data-slot="banner-content">
          <div data-slot="banner-title">
            {sign ? <span data-visually-hidden="">{strings[sign.word]}: </span> : null}
            {title}
          </div>
          {hasContent(children) ? <div data-slot="banner-description">{children}</div> : null}
        </div>
        {hasContent(actions) ? <div data-slot="banner-actions">{actions}</div> : null}
      </div>
      {onDismiss ? (
        <div data-slot="banner-dismiss">
          <IconButton size="sm" label={strings.dismiss} icon={<Icon name="close" />} onClick={() => onDismiss()} />
        </div>
      ) : null}
    </div>
  );
}
