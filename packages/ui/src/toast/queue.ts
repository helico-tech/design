import { Toast as BaseToast } from '@base-ui/react/toast';
import type * as React from 'react';
import type { Tone } from '../core/status';

/** A second way to do something, never the only one: the message goes away. */
export interface ToastAction {
  /** A verb: "Undo". */
  label: string;
  /** The message closes after it. */
  onClick: () => void;
}

export interface ToastOptions {
  /** A message with the same `id` takes the place of the one that is there. */
  id?: string;
  tone?: Tone;
  description?: React.ReactNode;
  action?: ToastAction;
  /**
   * Milliseconds. Without it there is time to read all words, and more with an action. `danger` stays until people close
   * it, as `'stay'` and `Infinity` do. The time stops under the pointer, with the focus in it, while the window is not in
   * use and while there is no room for the message.
   */
  duration?: number | 'stay';
  /** After it closed, by people or because the time was over. */
  onClose?: () => void;
}

/** What comes when the work is done. A text, options with a title, or a function of the result. */
type After<Value> = (ToastOptions & { title: string }) | string | ((value: Value) => string);

export interface ToastPromiseOptions<Value> {
  loading: string;
  success: After<Value>;
  /** Also show an error where people work: this message goes away. */
  error: After<unknown>;
}

export interface ToastQueue {
  /** Shows a message and returns its `id`. */
  (title: string, options?: ToastOptions): string;
  /** Closes one, or all of them. */
  close: (id?: string) => void;
  /**
   * Shows that something is going on, and then how it ended. When people closed the message before the end, only an error
   * comes back. Returns the promise as it is, so that the app handles its error.
   */
  promise: <Value>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) => Promise<Value>;
}

/** What a message carries through Base UI. */
export interface ToastData {
  tone: Tone;
  loading?: boolean;
  action?: ToastAction;
  /** Milliseconds that people see it, or 0 for one that stays. */
  time?: number;
}

type Manager = ReturnType<typeof BaseToast.createToastManager<ToastData>>;
interface QueueParts {
  manager: Manager;
  /** Called by a `Toaster` when it can show something. Returns the function for when it goes away. */
  open: () => () => void;
}
const partsOf = new WeakMap<ToastQueue, QueueParts>();

export function partsOfQueue(queue: ToastQueue): QueueParts {
  const parts = partsOf.get(queue);
  if (!parts) throw new Error('A Toaster needs a queue of createToastQueue.');
  return parts;
}

/** About 200 words in a minute, which is slow, and time to look there first. */
function readingTime(title: string, { description, action }: ToastOptions): number {
  const words = `${title} ${typeof description === 'string' ? description : ''}`.split(/\s+/).length;
  return Math.max(5000, 2000 + words * 300) + (action ? 3000 : 0);
}

/** A browser takes a longer time for none at all. */
const longestTime = 2 ** 31 - 1;

function toBase(title: string, options: ToastOptions): Parameters<Manager['add']>[0] {
  const { tone = 'neutral', description, action, duration = tone === 'danger' ? 'stay' : undefined, onClose } = options;
  const stays = duration === 'stay' || (duration !== undefined && duration > longestTime);
  const time = stays ? 0 : (duration ?? readingTime(title, options));
  return {
    title,
    description,
    data: { tone, action, loading: false, time },
    timeout: time,
    priority: tone === 'danger' ? 'high' : 'low',
    onClose,
  };
}

const optionsOf = (after: (ToastOptions & { title: string }) | string): ToastOptions & { title: string } =>
  typeof after === 'string' ? { title: after } : after;

/** For an app with a place of its own for some messages. Give it to a `Toaster`. */
export function createToastQueue(): ToastQueue {
  const manager: Manager = BaseToast.createToastManager<ToastData>();
  let places = 0;
  let count = 0;
  // A message can come before the page is there, for example of the first request. It waits for the `Toaster`.
  const waiting: (() => void)[] = [];
  const whenOpen = (show: () => void): void => {
    if (places > 0) show();
    else waiting.push(show);
  };
  const newId = (): string => `toast-${(count += 1)}`;

  const queue = ((title, options = {}) => {
    const id = options.id ?? newId();
    whenOpen(() => manager.add({ ...toBase(title, options), id }));
    return id;
  }) as ToastQueue;
  queue.close = (id) => whenOpen(() => manager.close(id));
  queue.promise = <Value>(promise: Promise<Value>, { loading, success, error }: ToastPromiseOptions<Value>) => {
    const id = newId();
    let isClosed = false;
    const onClose = (): void => {
      isClosed = true;
    };
    whenOpen(() => manager.add({ id, title: loading, timeout: 0, data: { tone: 'neutral', loading: true }, onClose }));
    const wordsOf = <Result>(after: After<Result>, result: Result): ReturnType<typeof optionsOf> => {
      try {
        return optionsOf(typeof after === 'function' ? after(result) : after);
      } catch (mistake) {
        // The app hears of its mistake, and nobody waits for work that is done.
        queue.close(id);
        throw mistake;
      }
    };
    const end = <Result>(tone: Tone, after: After<Result>, result: Result): void => {
      const { title, ...options } = wordsOf(after, result);
      const message = toBase(title, { tone, ...options });
      whenOpen(() => {
        // Not an update: the message is gone when its `Toaster` went away in the meantime.
        if (!isClosed || tone === 'danger') manager.add({ ...message, id });
      });
    };
    promise.then(
      (value) => end('success', success, value),
      (reason: unknown) => end('danger', error, reason),
    );
    return promise;
  };
  partsOf.set(queue, {
    manager,
    open: () => {
      places += 1;
      for (const show of waiting.splice(0)) show();
      return () => {
        places -= 1;
      };
    },
  });
  return queue;
}

/**
 * Says shortly that something happened: `toast('Crossing cancelled', { action: { label: 'Undo', onClick } })`. Works
 * everywhere, also outside React, once there is a `Toaster` in the app.
 */
export const toast: ToastQueue = createToastQueue();
