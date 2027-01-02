'use client';

import type * as React from 'react';
import { Button } from '../button/button';
import { useFocusAfterRemoval } from '../core/focus';
import { fill, numberFormatter, useLocale } from '../core/locale';
import type { StatusProps } from '../core/status';
import { useDesign } from '../design/provider';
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
}: {
  label: string;
  children: string;
  onClick: () => void;
  instead: () => HTMLElement | null;
}): React.ReactElement {
  const part = useFocusAfterRemoval<HTMLSpanElement>(undefined, instead);
  return (
    <span ref={part} data-slot="attachment-retry">
      <Button size="sm" onClick={onClick} aria-label={label}>
        {children}
      </Button>
    </span>
  );
}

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
  const part = useFocusAfterRemoval(ref);
  const dot = name.lastIndexOf('.');
  const extension = dot > 0 ? name.slice(dot) : '';
  const running = status === 'uploading' || status === 'processing';
  const percent =
    typeof progress === 'number' && Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : null;
  const estimate =
    percent === null ? '' : numberFormatter(locale, { style: 'percent' }).format(Math.floor(percent / 10) / 10);
  const label = strings[statusLabel[status]];
  return (
    <div
      {...props}
      ref={part}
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
      {src ? <img data-slot="attachment-preview" src={src} alt="" /> : <FileIcon name={name} type={type} decorative />}
      <div data-slot="attachment-details">
        <bdi data-slot="attachment-name" title={name} aria-label={name}>
          <span data-slot="attachment-stem">{name.slice(0, name.length - extension.length)}</span>
          {extension && <span data-slot="attachment-extension">{extension}</span>}
        </bdi>
        {size !== undefined && (
          <span data-slot="attachment-size">
            {numberFormatter(locale, { style: 'unit', unit: 'byte' }).format(size)}
          </span>
        )}
        {struck && <span data-visually-hidden="">{struck}</span>}
        <output data-slot="attachment-announcement">
          {label}
          {running && estimate ? ' · ' + estimate : ''}
        </output>
        {running && <Progress aria-label={label} value={percent} showValue="none" />}
      </div>
      {(onRemove || (status === 'failed' && onRetry)) && (
        <div data-slot="attachment-actions">
          {status === 'failed' && onRetry && (
            <RetryAttachment
              onClick={onRetry}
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
