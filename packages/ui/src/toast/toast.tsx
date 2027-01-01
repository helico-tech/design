'use client';

import { Toast as BaseToast } from '@base-ui/react/toast';
import * as React from 'react';
import { Button } from '../button/button';
import { LayerBoundary } from '../core/boundaries';
import { hasContent } from '../core/has-content';
import { toneSigns } from '../core/status';
import { useDesign } from '../design/provider';
import { IconButton } from '../icon-button/icon-button';
import { Icon } from '../icons/icon';
import { layerProps } from '../layer/layer';
import { partsOfQueue, type ToastData, type ToastQueue, toast as appQueue } from './queue';

export {
  createToastQueue,
  type ToastAction,
  type ToastOptions,
  type ToastPromiseOptions,
  type ToastQueue,
  toast,
} from './queue';

type Message = ReturnType<typeof BaseToast.useToastManager<ToastData>>['toasts'][number];

/** Goes away in every direction that a finger likes, because only a design knows at which edge it stands. */
const everyDirection: React.ComponentProps<typeof BaseToast.Root>['swipeDirection'] = ['up', 'down', 'left', 'right'];

/** A short message that something happened. It goes away by itself, so it is never the only place of an error. */
export function Toast({ message }: { message: Message }): React.ReactElement {
  const { strings } = useDesign();
  const { close, update } = BaseToast.useToastManager<ToastData>();
  const { tone, loading = false, action, time = 0 } = message.data ?? { tone: 'neutral' };
  // Its time begins when people can see it. Base UI also counts while there is no room for it.
  const timeout = message.limited ? 0 : time;
  const { id } = message;
  React.useEffect(() => {
    if (message.timeout !== timeout) update(id, { timeout });
  }, [id, message.timeout, timeout, update]);
  const sign = tone === 'neutral' ? null : toneSigns[tone];
  return (
    <BaseToast.Root
      {...layerProps('note')}
      toast={message}
      // Base UI hides a problem and every cross from a screen reader until the focus is on them, and a phone has no F6. So
      // they can be found, and `aria-live` keeps them out of what is said by itself: a problem has an alert of its own.
      aria-hidden={undefined}
      aria-live={tone === 'danger' ? 'off' : undefined}
      swipeDirection={everyDirection}
      // Closes the message and nothing else. A dialog under it hears the key too, and people would lose what they typed.
      onKeyDown={(event) => {
        if (event.key === 'Escape') event.stopPropagation();
      }}
      data-slot="toast"
      data-tone={tone}
      data-loading={loading ? '' : undefined}
    >
      <LayerBoundary>
        {sign || loading ? (
          <span data-slot="toast-icon">
            <Icon name={loading ? 'spinner' : (sign?.icon ?? 'info')} />
            <span data-visually-hidden="">{loading ? strings.loading : sign ? strings[sign.word] : null}</span>
          </span>
        ) : null}
        <div data-slot="toast-text">
          <BaseToast.Title data-slot="toast-title" render={<div />} />
          {hasContent(message.description) ? (
            <BaseToast.Description data-slot="toast-description" render={<div />} />
          ) : null}
        </div>
        {action ? (
          <span data-slot="toast-action">
            <Button
              size="sm"
              onClick={() => {
                // First, because the action may show a message in its place, and may put the focus somewhere.
                close(message.id);
                action.onClick();
              }}
            >
              {action.label}
            </Button>
          </span>
        ) : null}
        <span data-slot="toast-close" aria-live="off">
          <BaseToast.Close
            aria-hidden={undefined}
            render={<IconButton label={strings.dismiss} icon={<Icon name="close" />} size="sm" tooltip={false} />}
          />
        </span>
      </LayerBoundary>
    </BaseToast.Root>
  );
}

export interface ToasterProps {
  /** A queue of its own. Default: the one of `toast`. */
  queue?: ToastQueue;
  /** How many show at once. The oldest wait out of view, and their time with them. */
  limit?: number;
}

/**
 * The place of the messages. F6 brings the keyboard there and back. When floating panels are open, F6 visits them first.
 * Put one in the app, inside the `DesignProvider` and not
 * in a page: the messages in it go when it goes, without `onClose`.
 */
export function Toaster({ queue = appQueue, limit = 3 }: ToasterProps): React.ReactElement {
  const { portal, strings } = useDesign();
  const { manager, open } = partsOfQueue(queue);
  // The effects of the provider inside run first, so it hears what was waiting.
  React.useEffect(() => open(), [open]);
  return (
    <BaseToast.Provider toastManager={manager} limit={limit}>
      <BaseToast.Portal container={portal}>
        <BaseToast.Viewport data-slot="toast-viewport" aria-label={strings.notifications}>
          <Messages />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

function Messages(): React.ReactNode {
  const { toasts } = BaseToast.useToastManager<ToastData>();
  return toasts.map((message) => <Toast key={message.id} message={message} />);
}
