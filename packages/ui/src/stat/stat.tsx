'use client';

import * as React from 'react';
import { hasContent } from '../core/has-content';
import { fill, numberFormatter, useLocale } from '../core/locale';
import { sticksOut } from '../core/room';
import { useDesign } from '../design/provider';
import { FormattedNumber } from '../formatted-number/formatted-number';
import { Icon } from '../icons/icon';
import { InfoTip } from '../info-tip/info-tip';
import { Skeleton } from '../skeleton/skeleton';
import type { statSpec } from './stat.spec';

export interface StatProps extends Omit<React.ComponentProps<'div'>, 'children' | 'onClick'> {
  /** What is counted: "Bookings". */
  label: string;
  /**
   * A number is written in the language of the page, and shorter when it has no room: "1.23M". Anything else stands as it is:
   * "4 min 12 s". `null` is a dash.
   */
  value: React.ReactNode;
  format?: Intl.NumberFormatOptions;
  /** Against the period before. A part, so 0.12 is "+12%", unless `changeFormat` says something else. */
  change?: number | null;
  changeFormat?: Intl.NumberFormatOptions;
  /** What the change is against: "last week". */
  period?: string;
  /** Whether more is good. It gives the change its colour, and `neutral` gives none. */
  better?: 'down' | 'neutral' | 'up';
  /** A `Sparkline`. With `label={null}`, because the change says the same. */
  trend?: React.ReactNode;
  /** One or two sentences behind an "i": how it is counted. */
  info?: React.ReactNode;
  /** Makes the whole tile a button, such as one that shows this number in the chart below. Then give `selected` too. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** The one that the chart shows. */
  selected?: boolean;
  /** Nobody sees the old values then. Everything that you give keeps its room, so nothing moves when the new ones come. */
  loading?: boolean;
  size?: (typeof statSpec.axes.size)[number];
}

const percent: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 1 };

/** For a tile that has no room for all digits. Three are enough to compare, and people hear the whole number. */
function StatNumber({
  value,
  format,
}: {
  value: number | null | undefined;
  format: Intl.NumberFormatOptions | undefined;
}): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const fit = (): void => {
      root.removeAttribute('data-short');
      root.toggleAttribute('data-short', sticksOut(root));
    };
    // Now, because these may be other digits, and later in a frame of its own: the short number can have another height.
    fit();
    let frame = 0;
    const fitSoon = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const observer = new ResizeObserver(fitSoon);
    observer.observe(root);
    document.fonts.addEventListener('loadingdone', fitSoon);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fitSoon);
    };
  });
  return (
    <div ref={ref} data-slot="stat-value">
      <FormattedNumber value={value} format={format} />
      {typeof value === 'number' && Number.isFinite(value) ? (
        // `structure.css` shows one of the two, so that a change of the width draws nothing again.
        <FormattedNumber
          aria-hidden
          value={value}
          format={{
            ...format,
            notation: 'compact',
            minimumSignificantDigits: 1,
            maximumSignificantDigits: 3,
            // Both would be an error with rounding to 5 cents.
            roundingIncrement: 1,
          }}
        />
      ) : null}
    </div>
  );
}

/** One number that matters, with its name and how it changed. For several facts about one thing use `DescriptionList`. */
export function Stat({
  label,
  value,
  format,
  change,
  changeFormat = percent,
  period,
  better = 'neutral',
  trend,
  info,
  onClick,
  selected,
  loading = false,
  size = 'md',
  ...props
}: StatProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const hasChange = change !== undefined && change !== null && Number.isFinite(change);
  // As people read it: a change that is written as 0 goes neither up nor down.
  const sign = numberFormatter(locale, { ...changeFormat, signDisplay: 'exceptZero' })
    .formatToParts(hasChange ? change : 0)
    .find(({ type }) => type === 'plusSign' || type === 'minusSign')?.type;
  const direction = sign === 'plusSign' ? 'up' : sign === 'minusSign' ? 'down' : 'flat';
  const tone = direction === 'flat' || better === 'neutral' ? 'neutral' : direction === better ? 'success' : 'danger';
  const isNumber = value === null || value === undefined || typeof value === 'number';
  const written = hasChange
    ? numberFormatter(locale, { signDisplay: 'exceptZero', ...changeFormat }).format(change)
    : '';
  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
      role="group"
      aria-label={label}
      aria-busy={loading || undefined}
      aria-current={(selected && !onClick) || undefined}
      {...props}
      data-slot="stat"
      data-size={size}
      data-pressable={onClick ? '' : undefined}
      data-selected={selected ? '' : undefined}
      data-loading={loading ? '' : undefined}
    >
      <div data-slot="stat-label">
        {onClick ? (
          <button type="button" onClick={onClick} aria-pressed={selected} data-slot="stat-press">
            {label}
          </button>
        ) : (
          <span>{label}</span>
        )}
        {hasContent(info) ? <InfoTip label={label}>{info}</InfoTip> : null}
      </div>
      <div data-slot="stat-body">
        {isNumber && !loading ? (
          <StatNumber value={value} format={format} />
        ) : (
          <div data-slot="stat-value">
            {loading ? <Skeleton width="md" /> : typeof value === 'string' ? <bdi>{value}</bdi> : value}
          </div>
        )}
        {loading && (hasChange || period) ? (
          <div data-slot="stat-change" data-tone="neutral" data-direction="flat">
            <Skeleton width="md" />
          </div>
        ) : null}
        {hasChange && !loading ? (
          <div data-slot="stat-change" data-tone={tone} data-direction={direction}>
            {direction === 'flat' ? null : (
              <span data-slot="stat-change-icon" aria-hidden="true">
                <Icon name={direction === 'up' ? 'trendUp' : 'trendDown'} />
              </span>
            )}
            <span aria-hidden={period ? true : undefined}>{written}</span>
            {period ? (
              <>
                <span data-slot="stat-period" aria-hidden="true">
                  {period}
                </span>
                <span data-visually-hidden="">{fill(strings.trendAgainst, { change: written, period })}</span>
              </>
            ) : null}
          </div>
        ) : null}
        {hasContent(trend) ? <div data-slot="stat-trend">{trend}</div> : null}
      </div>
    </div>
  );
}

export interface StatGroupProps extends React.ComponentProps<'div'> {
  /** What the numbers are about, for people who hear the page. */
  label: string;
}

/** Some `Stat`s in a row, which share the room and go on below when there is too little. */
export function StatGroup({ label, ...props }: StatGroupProps): React.ReactElement {
  // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset is for a form.
  return <div role="group" {...props} aria-label={label} data-slot="stat-group" />;
}
