'use client';

import * as React from 'react';
import { Button } from '../button/button';
import { useDisabled } from '../core/disabled-context';
import { useFocusAfterRemoval } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import type { StatusProps } from '../core/status';
import { useDesign } from '../design/provider';
import { useFieldControl } from '../field/field-context';
import { FileIcon } from '../file-icon/file-icon';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { Progress } from '../progress/progress';
import type { attachmentSpec } from './attachment.spec';

type Axes = typeof attachmentSpec.axes;
export interface AttachmentProps extends Omit<React.ComponentProps<'div'>, 'children'>, StatusProps {
  name: string;
  /** Bytes, if known. */
  size?: number;
  type?: string;
  /** Address of a preview image, when there is one. */
  src?: string;
  status?: Axes['status'][number];
  layout?: Axes['layout'][number];
  /** Percent uploaded, or null until known. */
  progress?: number | null;
  selected?: boolean;
  onRemove?: () => void;
  onRetry?: () => void;
}

const statusLabel = {
  ready: 'attachmentReady',
  waiting: 'attachmentWaiting',
  uploading: 'attachmentUploading',
  processing: 'attachmentProcessing',
  failed: 'attachmentFailed',
} as const;

export function AttachmentGroup(props: React.ComponentProps<'div'>): React.ReactElement {
  return <div {...props} data-slot="attachment-group" />;
}

function RetryAttachment({
  label,
  children,
  onClick,
  instead,
  disabled,
}: {
  label: string;
  children: string;
  onClick: () => void;
  instead: () => HTMLElement | null;
  disabled: boolean;
}): React.ReactElement {
  const part = useFocusAfterRemoval<HTMLSpanElement>(undefined, instead);
  return (
    <span ref={part} data-slot="attachment-retry">
      <Button size="sm" disabled={disabled} onClick={onClick} aria-label={label}>
        {children}
      </Button>
    </span>
  );
}

/** A file in a collection, with its preview, status and actions. */
export function Attachment({
  name,
  size,
  type,
  src,
  status = 'ready',
  layout = 'row',
  progress,
  selected,
  tone = 'neutral',
  struck,
  onRemove,
  onRetry,
  ref,
  ...props
}: AttachmentProps): React.ReactElement {
  const { strings } = useDesign();
  const locale = useLocale();
  const field = useFieldControl('group', undefined, false);
  const blocked = useDisabled(field?.disabled);
  const part = useFocusAfterRemoval(ref);
  const dot = name.lastIndexOf('.');
  const tail = name.slice(dot + 1);
  const extension = dot > 0 && /^[\p{L}\p{N}]{1,12}$/u.test(tail) ? '.' + tail : '';
  const [failedSrc, setFailedSrc] = React.useState<string>();
  const running = status === 'uploading' || status === 'processing';
  const percent =
    typeof progress === 'number' && Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : null;
  const estimate =
    percent === null ? '' : numberFormatter(locale, { style: 'percent' }).format(Math.floor(percent / 10) / 10);
  const statusText = strings[statusLabel[status]];
  const label = status === 'ready' ? statusText : fill(strings.attachmentStatusName, { status: statusText, name });
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;
  const unit =
    size && Number.isFinite(size) ? Math.min(units.length - 1, Math.max(0, Math.floor(Math.log10(size) / 3))) : 0;
  return (
    <div
      {...props}
      ref={part}
      role={field ? 'group' : props.role}
      aria-labelledby={props['aria-labelledby'] ?? field?.labelId}
      aria-describedby={props['aria-describedby'] ?? field?.describedBy}
      tabIndex={props.tabIndex ?? -1}
      data-slot="attachment"
      data-status={status}
      data-layout={layout}
      data-tone={tone}
      data-selected={selected ? '' : undefined}
      data-struck={struck ? '' : undefined}
      data-invalid={status === 'failed' ? '' : undefined}
      data-loading={running || status === 'waiting' ? '' : undefined}
    >
      {src && failedSrc !== src ? (
        <img key={src} data-slot="attachment-preview" src={src} alt="" onError={() => setFailedSrc(src)} />
      ) : (
        <FileIcon name={name} type={type} decorative />
      )}
      <div data-slot="attachment-details">
        <bdi data-slot="attachment-name" title={name}>
          <span data-slot="attachment-stem">{name.slice(0, name.length - extension.length)}</span>
          {extension && <span data-slot="attachment-extension">{extension}</span>}
        </bdi>
        {size !== undefined && (
          <span data-slot="attachment-size">
            {numberFormatter(locale, {
              style: 'unit',
              unit: units[unit],
              maximumFractionDigits: unit === 0 ? 0 : 1,
            }).format(size / 1000 ** unit)}
          </span>
        )}
        {selected && <span data-visually-hidden="">{strings.attachmentSelected}</span>}
        {struck && <span data-visually-hidden="">{struck}</span>}
        <output data-slot="attachment-announcement">
          {statusText}
          {running && estimate ? ' · ' + estimate : ''}
        </output>
        {running && <Progress aria-label={label} value={percent} showValue="none" />}
      </div>
      {(onRemove || (status === 'failed' && onRetry)) && (
        <div data-slot="attachment-actions">
          {status === 'failed' && onRetry && (
            <RetryAttachment
              onClick={onRetry}
              disabled={blocked}
              label={fill(strings.attachmentRetry, { name })}
              instead={() => part.current?.querySelector('[data-slot="attachment-remove"] button') ?? part.current}
            >
              {strings.retry}
            </RetryAttachment>
          )}
          {onRemove && (
            <span data-slot="attachment-remove">
              <IconButton
                size="sm"
                onClick={onRemove}
                disabled={blocked}
                label={fill(strings.remove, { name })}
                icon={<Icon name="close" />}
              />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
