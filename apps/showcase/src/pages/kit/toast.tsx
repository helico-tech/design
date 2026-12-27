import { Button, createToastQueue, Stack, Toaster, toast } from '@helico-tech/ui';
import * as React from 'react';
import { Panel } from '../../kit/matrix';
import { Scene } from '../../kit/scene';

const undo = { label: 'Undo', onClick: () => undefined };

export default function ToastKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="F6 brings the keyboard there. The time stops under the pointer.">
        <Stack direction="row" wrap>
          <Button onClick={() => toast('Crossing SK 112 cancelled', { action: undo })}>Cancel</Button>
          <Button onClick={() => toast('Manifest sent', { tone: 'success' })}>Send</Button>
          <Button
            onClick={() =>
              void toast.promise(
                new Promise((resolve) => {
                  setTimeout(resolve, 2000);
                }),
                { loading: 'Printing', success: 'Printed 48 tickets', error: 'The printer does not answer' },
              )
            }
          >
            Print
          </Button>
        </Stack>
        <Toaster />
      </Panel>
      <Panel title="Open">
        <Scene id="toast/tones" height={640} />
        <Scene id="toast/loading" height={240} />
        <Scene id="toast/tones" height={640} width={390} />
        <Scene id="toast/long" height={320} width={390} />
      </Panel>
    </>
  );
}

function Shown({ show }: { show: (queue: ReturnType<typeof createToastQueue>) => void }): React.ReactElement {
  const [queue] = React.useState(createToastQueue);
  const start = React.useEffectEvent(() => show(queue));
  React.useEffect(() => {
    const timer = setTimeout(start, 50);
    return () => clearTimeout(timer);
  }, []);
  return <Toaster queue={queue} limit={5} />;
}

export const scenes = {
  tones: () => (
    <Shown
      show={(queue) => {
        const duration = 'stay';
        queue('Crossing SK 112 cancelled', { action: undo, duration });
        queue('A new version is ready', { tone: 'info', description: 'It starts when you reload the page.', duration });
        queue('Manifest sent', { tone: 'success', duration });
        queue('Two cars do not fit', { tone: 'warning', description: 'They go with the 08:40.', duration });
        queue('The printer does not answer', { tone: 'danger', action: { ...undo, label: 'Try again' }, duration });
      }}
    />
  ),
  long: () => (
    <Shown
      show={(queue) => {
        queue('Überfahrtsgenehmigung nicht gespeichert', {
          tone: 'danger',
          description: 'Die Hafenverwaltung Veldhaven antwortet nicht. Ihre Angaben sind noch da.',
          action: { ...undo, label: 'Erneut versuchen' },
        });
      }}
    />
  ),
  loading: () => (
    <Shown
      show={(queue) => {
        void queue.promise(new Promise(() => undefined), { loading: 'Printing', success: '', error: '' });
      }}
    />
  ),
};
