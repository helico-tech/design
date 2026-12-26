import { Button, ConfirmDialog, type ConfirmDialogProps, Stack } from '@helico-tech/ui';
import { CalendarX2, Ship } from 'lucide-react';
import { Panel } from '../../kit/matrix';
import { PressOnce } from '../../kit/press';
import { Scene } from '../../kit/scene';

const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 1500));

const examples = {
  neutral: {
    title: 'Publish the summer timetable?',
    description: 'Passengers can book the new crossings at once.',
    confirmText: 'Publish',
    icon: <Ship />,
    onConfirm: wait,
  },
  danger: {
    title: 'Cancel the 23:10 to Sundholm?',
    description: 'All 214 passengers get their money back. You cannot undo this.',
    confirmText: 'Cancel crossing',
    cancelText: 'Keep it',
    tone: 'danger',
    icon: <CalendarX2 />,
    onConfirm: wait,
  },
  typing: {
    title: 'Remove the ship “Meridiaan”?',
    description: 'Its timetable and maintenance log are removed too. You cannot undo this.',
    confirmText: 'Remove ship',
    tone: 'danger',
    requireTyping: 'Meridiaan',
    onConfirm: wait,
  },
  long: {
    title: 'Remove “Fahrplanabweichungsbenachrichtigungseinstellungen”?',
    description: Array.from(
      { length: 9 },
      (_, index) =>
        `Step ${index + 1}: passengers of the day get a message, their money goes back to the card they paid with, and the berth is free for others. `,
    ).join(''),
    confirmText: 'Remove settings',
    tone: 'danger',
    requireTyping: 'Remove',
    onConfirm: wait,
  },
  failing: {
    title: 'Cancel the 23:10 to Sundholm?',
    confirmText: 'Cancel crossing',
    cancelText: 'Keep it',
    tone: 'danger',
    onConfirm: () => Promise.reject(new Error('The booking system does not answer. Nothing was changed.')),
  },
} as const satisfies Record<string, ConfirmDialogProps>;

export default function ConfirmDialogKit(): React.ReactElement {
  return (
    <>
      <Panel title="Real use" note="The last one fails, and says so in the dialog.">
        <Stack direction="row" wrap>
          {Object.entries(examples).map(([name, example]) => (
            <ConfirmDialog key={name} {...example} trigger={<Button>{example.confirmText}</Button>} />
          ))}
        </Stack>
      </Panel>
      <Panel title="Open">
        <Scene id="confirm-dialog/neutral" height={480} />
        <Scene id="confirm-dialog/danger" height={480} />
        <Scene id="confirm-dialog/typing" height={480} />
        <Scene id="confirm-dialog/failing" height={480} />
        <Scene id="confirm-dialog/long" height={480} width={390} />
      </Panel>
    </>
  );
}

export const scenes = {
  neutral: () => <ConfirmDialog {...examples.neutral} defaultOpen />,
  danger: () => <ConfirmDialog {...examples.danger} defaultOpen />,
  typing: () => <ConfirmDialog {...examples.typing} defaultOpen />,
  long: () => <ConfirmDialog {...examples.long} defaultOpen />,
  failing: () => (
    <PressOnce name="Cancel crossing">
      <ConfirmDialog {...examples.failing} defaultOpen />
    </PressOnce>
  ),
};
